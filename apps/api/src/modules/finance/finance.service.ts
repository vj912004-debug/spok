import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  ageing, dec, formatDate, gstr1, gstr3b, money2, profitAndLoss, todayIst, trialBalance,
  type AccountType, type GstDoc,
} from '@sumesh/domain';
import { NON_TRADING_KINDS } from '@sumesh/domain';
import { PrismaService } from '../../prisma/prisma.service.js';
import { BusinessError, notFound } from '../../core/business-error.js';
import { type Ctx } from '../../core/company-context.js';

const iso = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : null);
const LIVE = ['APPROVED', 'CLOSED'];
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const day = (s: string | undefined, fallback: string) => { if (s && !DAY.test(s)) throw new BusinessError('Date must be YYYY-MM-DD.'); return s || fallback; };
const d0 = (s: string) => new Date(`${s}T00:00:00Z`);
const d1 = (s: string) => new Date(`${s}T23:59:59.999Z`);

/** Phase 7 finance reports, GST returns and machine / cost-centre costing, all read from the ledger and documents. */
@Injectable()
export class FinanceService {
  constructor(private readonly prisma: PrismaService) {}

  private fyStart(ctx: Ctx) { return ctx.fy ? iso(ctx.fy.startDate)! : `${todayIst().slice(0, 4)}-04-01`; }

  private lineWhere(ctx: Ctx, from: string, to: string): Prisma.JournalLineWhereInput {
    return { journal: { companyId: ctx.companyId, voucherDate: { gte: d0(from), lte: d1(to) } } };
  }

  async accounts() {
    return this.prisma.ledgerAccount.findMany({ where: { isActive: true }, orderBy: { code: 'asc' }, select: { id: true, code: true, name: true, accountType: true, systemKey: true, description: true } });
  }

  async trialBalance(ctx: Ctx, fromQ?: string, toQ?: string) {
    const from = day(fromQ, this.fyStart(ctx)), to = day(toQ, todayIst());
    const sums = await this.prisma.journalLine.groupBy({ by: ['accountId'], where: this.lineWhere(ctx, from, to), _sum: { debit: true, credit: true } });
    const accts = await this.prisma.ledgerAccount.findMany({ where: { id: { in: sums.map((s) => s.accountId) } } });
    const tb = trialBalance(sums.map((s) => { const a = accts.find((x) => x.id === s.accountId)!; return { code: a.code, name: a.name, type: a.accountType as AccountType, debit: s._sum.debit?.toString() ?? 0, credit: s._sum.credit?.toString() ?? 0 }; }));
    return { from, to, ...tb, pnl: profitAndLoss(tb.rows) };
  }

  /** Account ledger with opening balance and running balance. */
  async ledger(ctx: Ctx, code: string, fromQ?: string, toQ?: string, party?: { type: string; id: string }) {
    const from = day(fromQ, this.fyStart(ctx)), to = day(toQ, todayIst());
    const acct = await this.prisma.ledgerAccount.findUnique({ where: { code } });
    if (!acct) throw notFound('Ledger account');
    const partyW = party ? { partyType: party.type, partyId: party.id } : {};
    const open = await this.prisma.journalLine.aggregate({ where: { accountId: acct.id, ...partyW, journal: { companyId: ctx.companyId, voucherDate: { lt: d0(from) } } }, _sum: { debit: true, credit: true } });
    const rows = await this.prisma.journalLine.findMany({
      where: { accountId: acct.id, ...partyW, ...this.lineWhere(ctx, from, to) },
      include: { journal: { select: { voucherNo: true, voucherDate: true, narration: true, docId: true, docType: true, docNo: true } } },
      orderBy: [{ journal: { voucherDate: 'asc' } }, { journal: { createdAt: 'asc' } }], take: 2000,
    });
    let bal = dec(open._sum.debit?.toString()).sub(dec(open._sum.credit?.toString()));
    const opening = money2(bal);
    const entries = rows.map((r) => {
      bal = bal.add(dec(r.debit.toString())).sub(dec(r.credit.toString()));
      return { id: r.id, date: iso(r.journal.voucherDate), voucherNo: r.journal.voucherNo, narration: r.journal.narration, docType: r.journal.docType, docId: r.journal.docId, docNo: r.journal.docNo, debit: r.debit.toString(), credit: r.credit.toString(), balance: money2(bal.abs()), side: bal.gte(0) ? 'Dr' : 'Cr', costCentre: r.costCentre, partyId: r.partyId };
    });
    return { account: acct, from, to, opening, openingSide: dec(opening).gte(0) ? 'Dr' : 'Cr', entries, closing: money2(bal.abs()), closingSide: bal.gte(0) ? 'Dr' : 'Cr' };
  }

  /** Customer / vendor statement: their debtors / creditors ledger plus deposits held (customers). */
  async partyLedger(ctx: Ctx, type: 'CUSTOMER' | 'VENDOR', id: string, from?: string, to?: string) {
    const party = type === 'CUSTOMER'
      ? await this.prisma.customer.findUnique({ where: { id }, select: { id: true, companyName: true, gstin: true } })
      : await this.prisma.vendor.findUnique({ where: { id }, select: { id: true, companyName: true, gstin: true } });
    if (!party) throw notFound(type === 'CUSTOMER' ? 'Customer' : 'Vendor');
    const code = type === 'CUSTOMER' ? '1200' : '2100';
    const ctl = await this.prisma.ledgerAccount.findUnique({ where: { systemKey: type === 'CUSTOMER' ? 'DEBTORS' : 'CREDITORS' } });
    const led = await this.ledger(ctx, ctl?.code ?? code, from, to, { type, id });
    let deposit: string | null = null;
    if (type === 'CUSTOMER') {
      const dep = await this.prisma.journalLine.aggregate({ where: { partyType: 'CUSTOMER', partyId: id, account: { systemKey: 'DEPOSITS' }, journal: { companyId: ctx.companyId } }, _sum: { debit: true, credit: true } });
      deposit = money2(dec(dep._sum.credit?.toString()).sub(dec(dep._sum.debit?.toString())));
    }
    return { party, type, ...led, depositHeld: deposit };
  }

  async ageing(ctx: Ctx, type: 'CUSTOMER' | 'VENDOR', asOfQ?: string) {
    const asOf = day(asOfQ, todayIst());
    const docs = await this.prisma.doc.findMany({
      where: { companyId: ctx.companyId, docType: { in: type === 'CUSTOMER' ? ['TI', 'DN'] : ['PB'] }, status: { in: LIVE }, balanceDue: { gt: 0 }, docDate: { lte: d1(asOf) } },
      select: { docNo: true, docDate: true, dueDate: true, balanceDue: true, customerId: true, vendorId: true, partyName: true },
    });
    return { asOf, type, ...ageing(docs.map((d) => ({ partyId: (type === 'CUSTOMER' ? d.customerId : d.vendorId) ?? '—', party: d.partyName ?? '—', docNo: d.docNo, date: iso(d.docDate)!, due: iso(d.dueDate), balance: d.balanceDue.toString() })), asOf) };
  }

  /** Income and expense by cost centre (manufacturing, rental, service, admin). */
  async costCentres(ctx: Ctx, fromQ?: string, toQ?: string) {
    const from = day(fromQ, this.fyStart(ctx)), to = day(toQ, todayIst());
    const rows = await this.prisma.journalLine.groupBy({ by: ['costCentre', 'accountId'], where: { ...this.lineWhere(ctx, from, to), account: { accountType: { in: ['INCOME', 'EXPENSE'] } } }, _sum: { debit: true, credit: true } });
    const accts = await this.prisma.ledgerAccount.findMany({ where: { id: { in: [...new Set(rows.map((r) => r.accountId))] } } });
    const centres = new Map<string, { income: ReturnType<typeof dec>; expense: ReturnType<typeof dec> }>();
    for (const r of rows) {
      const a = accts.find((x) => x.id === r.accountId)!;
      const c = centres.get(r.costCentre ?? 'ADMIN') ?? { income: dec(0), expense: dec(0) };
      const net = dec(r._sum.credit?.toString()).sub(dec(r._sum.debit?.toString()));
      if (a.accountType === 'INCOME') c.income = c.income.add(net); else c.expense = c.expense.sub(net);
      centres.set(r.costCentre ?? 'ADMIN', c);
    }
    return { from, to, centres: ['MFG', 'RENTAL', 'SERVICE', 'ADMIN'].map((k) => { const c = centres.get(k) ?? { income: dec(0), expense: dec(0) }; return { centre: k, income: money2(c.income), expense: money2(c.expense), margin: money2(c.income.sub(c.expense)) }; }) };
  }

  // ── costing ─────────────────────────────────────────────────────────────
  /** Machine P&L: build cost, income by kind (ledger), direct expenses and spares used on it. */
  async machineCosting(ctx: Ctx, machineId: string) {
    const m = await this.prisma.machine.findUnique({ where: { id: machineId }, select: { id: true, serialNumber: true, equipmentCode: true, name: true, ownershipType: true, status: true, originalCost: true, bookValue: true } });
    if (!m) throw notFound('Machine');
    const lines = await this.prisma.journalLine.findMany({ where: { machineId, journal: { companyId: ctx.companyId } }, include: { account: true, journal: { select: { voucherDate: true, docType: true, docId: true, docNo: true } } } });
    const income = new Map<string, ReturnType<typeof dec>>(); const expense = new Map<string, ReturnType<typeof dec>>();
    for (const l of lines) {
      const net = dec(l.credit.toString()).sub(dec(l.debit.toString()));
      if (l.account.accountType === 'INCOME') income.set(l.account.name, (income.get(l.account.name) ?? dec(0)).add(net));
      if (l.account.accountType === 'EXPENSE') expense.set(l.account.name, (expense.get(l.account.name) ?? dec(0)).sub(net));
    }
    const built = await this.prisma.machineEvent.findMany({ where: { equipmentId: machineId, amountKind: 'COST' }, select: { title: true, amount: true, docNo: true, occurredAt: true } });
    const buildCost = built.reduce((s, e) => s.add(dec(e.amount?.toString())), dec(0));
    // spares and material issued against the machine from stores after it was built (service visits, issues)
    const docs = await this.prisma.doc.findMany({ where: { companyId: ctx.companyId, machineId, docType: { in: ['SVR', 'MIS'] }, status: { in: LIVE } }, select: { id: true, docType: true } });
    const moves = docs.length ? await this.prisma.stockMove.aggregate({ where: { docId: { in: docs.filter((d) => d.docType === 'SVR').map((d) => d.id) } }, _sum: { value: true } }) : null;
    const spares = dec(moves?._sum.value?.toString());
    const totalIncome = [...income.values()].reduce((s, v) => s.add(v), dec(0));
    const totalExpense = [...expense.values()].reduce((s, v) => s.add(v), dec(0)).add(spares);
    const cost = buildCost.gt(0) ? buildCost : dec(m.originalCost?.toString());
    return {
      machine: m,
      buildCost: money2(cost), buildSource: buildCost.gt(0) ? 'job card material' : 'original cost (master)',
      income: [...income.entries()].map(([name, v]) => ({ name, amount: money2(v) })), totalIncome: money2(totalIncome),
      expenses: [...[...expense.entries()].map(([name, v]) => ({ name, amount: money2(v) })), ...(spares.gt(0) ? [{ name: 'Spares used on service visits (at cost)', amount: money2(spares) }] : [])], totalExpense: money2(totalExpense),
      operatingMargin: money2(totalIncome.sub(totalExpense)),
      paybackPct: cost.gt(0) ? totalIncome.sub(totalExpense).div(cost).mul(100).toFixed(1) : null,
    };
  }

  /** Rental fleet profitability: rent income vs direct costs per machine. */
  async fleetCosting(ctx: Ctx) {
    const fleet = await this.prisma.machine.findMany({ where: { ownershipType: 'RENTAL_FLEET' }, select: { id: true }, orderBy: { equipmentCode: 'asc' }, take: 300 });
    const out = [];
    for (const f of fleet) {
      const c = await this.machineCosting(ctx, f.id);
      out.push({ id: c.machine.id, serial: c.machine.serialNumber ?? c.machine.equipmentCode, name: c.machine.name, status: c.machine.status, buildCost: c.buildCost, income: c.totalIncome, expense: c.totalExpense, margin: c.operatingMargin, paybackPct: c.paybackPct });
    }
    return out;
  }

  // ── GST returns ─────────────────────────────────────────────────────────
  private month(m?: string) {
    const mm = m || todayIst().slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(mm)) throw new BusinessError('Month must be YYYY-MM.');
    const [y, mo] = mm.split('-').map(Number) as [number, number];
    const last = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    return { month: mm, from: `${mm}-01`, to: `${mm}-${String(last).padStart(2, '0')}` };
  }

  private async gstDocs(ctx: Ctx, types: string[], from: string, to: string): Promise<GstDoc[]> {
    const docs = await this.prisma.doc.findMany({
      where: { companyId: ctx.companyId, docType: { in: types }, status: { in: LIVE }, docDate: { gte: d0(from), lte: d1(to) }, OR: [{ kind: null }, { kind: { notIn: [...NON_TRADING_KINDS] } }] },
      include: { lines: { select: { hsn: true, uom: true, qty: true, taxRatePct: true, taxable: true, cgst: true, sgst: true, igst: true } } }, orderBy: [{ docDate: 'asc' }, { docNo: 'asc' }],
    });
    return docs.map((d) => ({
      docType: d.docType as GstDoc['docType'], docNo: d.docNo, docDate: iso(d.docDate)!, partyGstin: d.partyGstin, partyName: d.partyName, placeOfSupply: d.placeOfSupply ?? ctx.company.stateCode,
      reverseCharge: d.reverseCharge, grandTotal: d.grandTotal.toString(),
      lines: d.lines.map((l) => ({ hsn: l.hsn, uom: l.uom, qty: l.qty.toString(), taxRatePct: l.taxRatePct.toString(), taxable: l.taxable.toString(), cgst: l.cgst.toString(), sgst: l.sgst.toString(), igst: l.igst.toString() })),
    }));
  }

  async gstr1(ctx: Ctx, m?: string) {
    const p = this.month(m);
    return { ...p, gstin: ctx.company.gstin, ...gstr1(await this.gstDocs(ctx, ['TI', 'CN', 'DN'], p.from, p.to), ctx.company.stateCode) };
  }

  async gstr3b(ctx: Ctx, m?: string) {
    const p = this.month(m);
    return { ...p, gstin: ctx.company.gstin, ...gstr3b(await this.gstDocs(ctx, ['TI', 'CN', 'DN'], p.from, p.to), await this.gstDocs(ctx, ['PB', 'PDN'], p.from, p.to)) };
  }

  /** GSTR-1 in the GST offline-tool JSON shape (B2B, B2CS, CDNR, HSN) for upload. */
  async gstr1Json(ctx: Ctx, m?: string) {
    const r = await this.gstr1(ctx, m);
    const n = (v: string) => Number(v); // JSON numbers for the portal; values are already rounded to paise
    const fp = `${r.month.slice(5, 7)}${r.month.slice(0, 4)}`;
    const b2bBy = new Map<string, unknown[]>();
    for (const i of r.b2b) {
      const inv = { inum: i.docNo, idt: formatDate(i.docDate), val: n(i.value), pos: i.pos, rchrg: i.reverseCharge ? 'Y' : 'N', inv_typ: 'R', itms: i.rates.map((x, k) => ({ num: k + 1, itm_det: { rt: n(x.rate), txval: n(x.taxable), iamt: n(x.igst), camt: n(x.cgst), samt: n(x.sgst), csamt: 0 } })) };
      b2bBy.set(i.gstin, [...(b2bBy.get(i.gstin) ?? []), inv]);
    }
    return {
      gstin: r.gstin, fp, version: 'GST3.1.6', hash: 'hash',
      b2b: [...b2bBy.entries()].map(([ctin, inv]) => ({ ctin, inv })),
      b2cl: r.b2cl.map((i) => ({ pos: i.pos, inv: [{ inum: i.docNo, idt: formatDate(i.docDate), val: n(i.value), itms: i.rates.map((x, k) => ({ num: k + 1, itm_det: { rt: n(x.rate), txval: n(x.taxable), iamt: n(x.igst), csamt: 0 } })) }] })),
      b2cs: r.b2cs.map((x) => ({ sply_ty: x.pos === ctx.company.stateCode ? 'INTRA' : 'INTER', pos: x.pos, typ: 'OE', rt: n(x.rate), txval: n(x.taxable), iamt: n(x.igst), camt: n(x.cgst), samt: n(x.sgst), csamt: 0 })),
      cdnr: r.cdn.filter((c) => c.registered).map((c) => ({ ctin: c.gstin, nt: [{ ntty: c.kind === 'CN' ? 'C' : 'D', nt_num: c.docNo, nt_dt: formatDate(c.docDate), val: n(c.value), pos: ctx.company.stateCode, rchrg: 'N', inv_typ: 'R', itms: [{ num: 1, itm_det: { txval: n(c.taxable), csamt: 0 } }] }] })),
      hsn: { data: r.hsn.map((h, k) => ({ num: k + 1, hsn_sc: h.hsn, uqc: (h.uom || 'NOS').slice(0, 3).toUpperCase(), qty: n(h.qty), rt: n(h.rate), txval: n(h.taxable), iamt: n(h.igst), camt: n(h.cgst), samt: n(h.sgst), csamt: 0 })) },
    };
  }

  /** TDS: deducted by customers on receipts (receivable, claim in ITR / 26AS) and by us on vendor payments (payable by the 7th). */
  async tds(ctx: Ctx, m?: string) {
    const p = this.month(m);
    const docs = await this.prisma.doc.findMany({ where: { companyId: ctx.companyId, docType: { in: ['RCPT', 'PAY'] }, status: { in: LIVE }, tdsAmount: { gt: 0 }, docDate: { gte: d0(p.from), lte: d1(p.to) } }, select: { id: true, docType: true, docNo: true, docDate: true, partyName: true, partyGstin: true, grandTotal: true, tdsAmount: true, data: true }, orderBy: { docDate: 'asc' } });
    const rows = docs.map((d) => ({ id: d.id, docType: d.docType, docNo: d.docNo, date: iso(d.docDate), party: d.partyName, gross: money2(dec(d.grandTotal.toString()).add(dec(d.tdsAmount.toString()))), tds: d.tdsAmount.toString(), section: ((d.data as Record<string, unknown> | null)?.tdsSection as string | undefined) ?? null }));
    const sum = (t: string) => money2(rows.filter((r) => r.docType === t).reduce((s, r) => s.add(dec(r.tds)), dec(0)));
    return { ...p, receivable: rows.filter((r) => r.docType === 'RCPT'), payable: rows.filter((r) => r.docType === 'PAY'), totalReceivable: sum('RCPT'), totalPayable: sum('PAY') };
  }
}
