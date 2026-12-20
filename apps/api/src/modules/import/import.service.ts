import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  DOC_FORMS, DOC_IMPORT_TYPES, formatDate, formatIndianNumber, DOC_TYPES, OPENING_BALANCE_COLUMNS, OPENING_STOCK_COLUMNS, dec, docImportColumns, fyCode, groupDocRows, money2,
  parseCsv, parseOpeningBalances, parseOpeningStock, todayIst, type Row, type RowError,
} from '@sumesh/domain';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../../audit/audit.service.js';
import { DocEngineService, type LineInput } from '../../core/doc-engine.service.js';
import { ExcelService } from '../../core/excel.service.js';
import { StockService } from '../../core/stock.service.js';
import { BusinessError } from '../../core/business-error.js';
import { assertPerm, type Ctx } from '../../core/company-context.js';
import { LedgerService } from '../finance/ledger.service.js';

type Tx = Prisma.TransactionClient;
export type ImportResult = { kind: string; dryRun: boolean; total: number; ready: number; written: number; errors: RowError[]; created?: { ref: string; id: string; docNo: string }[]; note?: string };

export const IMPORT_KINDS = [
  { kind: 'opening-stock', label: 'Opening stock', perm: 'stores:create', help: 'Quantity and rate of each item in each store on the cut-over date. Serial-numbered items: one row per serial.' },
  { kind: 'opening-balances', label: 'Outstanding receivables and payables', perm: 'finance:create', help: 'Each unpaid customer invoice and vendor bill on the cut-over date. They appear in ageing and statements, receipts and payments settle them, and they post against the capital account. They are not in GST returns or sales.' },
  ...DOC_IMPORT_TYPES.map((t) => ({ kind: `doc-${t}`, label: `Open ${DOC_TYPES[t]!.label.toLowerCase()}s`, perm: `${DOC_TYPES[t]!.module}:create`, help: `One row per line; rows with the same Reference become one ${DOC_TYPES[t]!.label}. They are created as drafts for you to check and submit.` })),
] as const;

/**
 * Phase 10 — data migration from ST-ERP / Excel and from this database's old tables.
 * Every import checks all rows first (dry run) and writes nothing if any row is wrong.
 */
@Injectable()
export class ImportService {
  constructor(
    private readonly prisma: PrismaService, private readonly engine: DocEngineService, private readonly excel: ExcelService,
    private readonly stock: StockService, private readonly ledger: LedgerService, private readonly audit: AuditService,
  ) {}

  kinds(ctx: Ctx) {
    const can = (p: string) => ctx.user.roleCode === 'SUPER_ADMIN' || ctx.user.permissions.includes(p);
    return IMPORT_KINDS.map((k) => ({ ...k, allowed: can(k.perm), columns: this.columns(k.kind) }));
  }

  private columns(kind: string): string[] {
    if (kind === 'opening-stock') return OPENING_STOCK_COLUMNS;
    if (kind === 'opening-balances') return OPENING_BALANCE_COLUMNS;
    if (kind.startsWith('doc-')) return docImportColumns(kind.slice(4));
    throw new BusinessError(`Unknown import ${kind}.`);
  }

  async template(kind: string) {
    const cols = this.columns(kind);
    const buffer = await this.excel.workbook('Import', cols.map((h) => ({ header: h, key: h, value: () => '' })), []);
    return { buffer, fileName: `import-${kind}.xlsx` };
  }

  async rows(file: { buffer: Buffer; originalname: string }): Promise<Row[]> {
    if (/\.csv$/i.test(file.originalname)) return parseCsv(file.buffer.toString('utf8'));
    if (/\.xlsx$/i.test(file.originalname)) return this.excel.readRows(file.buffer);
    throw new BusinessError('Upload an .xlsx or .csv file.');
  }

  async run(ctx: Ctx, kind: string, rows: Row[], o: { dryRun: boolean; cutOver?: string }): Promise<ImportResult> {
    const def = IMPORT_KINDS.find((k) => k.kind === kind);
    if (!def) throw new BusinessError(`Unknown import ${kind}.`);
    assertPerm(ctx, def.perm);
    if (!rows.length) throw new BusinessError('The file has no rows under the header line.');
    const r = kind === 'opening-stock' ? await this.openingStock(ctx, rows, o.dryRun, o.cutOver)
      : kind === 'opening-balances' ? await this.openingBalances(ctx, rows, o.dryRun, o.cutOver)
      : await this.documents(ctx, kind.slice(4), rows, o.dryRun);
    await this.audit.log({ actorId: ctx.user.id, module: 'settings', action: o.dryRun ? 'IMPORT_CHECK' : 'IMPORT', entityType: `Import:${kind}`, after: { total: r.total, ready: r.ready, written: r.written, errors: r.errors.length } });
    return r;
  }

  // ── lookups (code, then GSTIN, then exact name) ─────────────────────────
  private async item(v: string) {
    return this.prisma.product.findFirst({ where: { OR: [{ productCode: { equals: v, mode: 'insensitive' } }, { barcode: v }, { name: { equals: v, mode: 'insensitive' } }] }, select: { id: true, name: true, hsnCode: true, trackSerial: true } });
  }
  private async store(v: string) {
    return this.prisma.warehouse.findFirst({ where: { OR: [{ code: { equals: v, mode: 'insensitive' } }, { name: { equals: v, mode: 'insensitive' } }] }, select: { id: true, name: true } });
  }
  private async party(type: 'CUSTOMER' | 'VENDOR', v: string) {
    const ci = { equals: v, mode: 'insensitive' as const };
    return type === 'CUSTOMER'
      ? this.prisma.customer.findFirst({ where: { OR: [{ customerCode: ci }, { gstin: v.toUpperCase() }, { companyName: ci }] }, select: { id: true, companyName: true, gstin: true } })
      : this.prisma.vendor.findFirst({ where: { OR: [{ vendorCode: ci }, { gstin: v.toUpperCase() }, { companyName: ci }] }, select: { id: true, companyName: true, gstin: true } });
  }
  private async machine(v: string) {
    return this.prisma.machine.findFirst({ where: { OR: [{ serialNumber: { equals: v, mode: 'insensitive' } }, { equipmentCode: v }] }, select: { id: true } });
  }

  // ── opening stock ───────────────────────────────────────────────────────
  private async openingStock(ctx: Ctx, rows: Row[], dryRun: boolean, cutOver?: string): Promise<ImportResult> {
    const cut = cutOverDate(cutOver);
    const { ok, bad } = parseOpeningStock(rows);
    const ready: { row: number; itemId: string; warehouseId: string; qty: string; rate: string; batchNo: string | null; serialNo: string | null }[] = [];
    for (const r of ok) {
      const errors: string[] = [];
      const [item, store] = await Promise.all([this.item(r.item), this.store(r.store)]);
      if (!item) errors.push(`No item with code ${r.item}.`);
      if (!store) errors.push(`No store called ${r.store}.`);
      if (item && store && await this.prisma.stockMove.findFirst({ where: { companyId: ctx.companyId, itemId: item.id, warehouseId: store.id, docType: 'OPENING' }, select: { id: true } })) errors.push(`${item.name} already has opening stock in ${store.name}.`);
      if (item?.trackSerial && !r.serialNo) errors.push(`${item.name} is serial-numbered: give one row per serial.`);
      if (errors.length) bad.push({ row: r.row, errors }); else ready.push({ row: r.row, itemId: item!.id, warehouseId: store!.id, qty: r.qty, rate: r.rate, batchNo: r.batchNo, serialNo: r.serialNo });
    }
    const base = { kind: 'opening-stock', dryRun, total: rows.length, ready: ready.length, errors: sortErr(bad) };
    if (dryRun || bad.length) return { ...base, written: 0, note: bad.length && !dryRun ? 'Nothing was imported: fix the rows above and upload again.' : `Stock date ${formatDate(cut)}.` };
    const date = new Date(`${cut}T00:00:00Z`);
    await this.prisma.$transaction(async (tx) => {
      for (const r of ready) await this.stock.move(tx, { companyId: ctx.companyId, itemId: r.itemId, warehouseId: r.warehouseId, date, qty: r.qty, rate: r.rate, docType: 'OPENING', docNo: `OPENING/${r.row}`, batchNo: r.batchNo, serialNo: r.serialNo }, true);
    }, { timeout: 120_000 });
    const value = money2(ready.reduce((s, r) => s.add(dec(r.qty).mul(r.rate)), dec(0)));
    return { ...base, written: ready.length, note: `Opening stock of ₹${formatIndianNumber(value, 2)} added as at ${formatDate(cut)}. Post the matching opening journal (stock against capital) if your books need it.` };
  }

  // ── outstanding receivables / payables ──────────────────────────────────
  private async openingBalances(ctx: Ctx, rows: Row[], dryRun: boolean, cutOver?: string): Promise<ImportResult> {
    const cut = cutOverDate(cutOver);
    const { ok, bad } = parseOpeningBalances(rows, cut);
    const ready: (typeof ok[number] & { partyId: string; partyName: string; gstin: string | null; docType: 'TI' | 'PB'; docNo: string })[] = [];
    for (const r of ok) {
      const p = await this.party(r.partyType, r.party);
      const docType = r.partyType === 'CUSTOMER' ? 'TI' : 'PB';
      const docNo = `OB/${r.billNo}`.slice(0, 60);
      if (!p) { bad.push({ row: r.row, errors: [`No ${r.partyType.toLowerCase()} with code, GSTIN or name ${r.party}.`] }); continue; }
      if (await this.prisma.doc.findFirst({ where: { companyId: ctx.companyId, docType, docNo }, select: { id: true } })) { bad.push({ row: r.row, errors: [`Bill ${r.billNo} was already imported.`] }); continue; }
      ready.push({ ...r, partyId: p.id, partyName: p.companyName, gstin: p.gstin, docType, docNo });
    }
    const base = { kind: 'opening-balances', dryRun, total: rows.length, ready: ready.length, errors: sortErr(bad) };
    if (dryRun || bad.length) return { ...base, written: 0, note: bad.length && !dryRun ? 'Nothing was imported: fix the rows above and upload again.' : `Cut-over date ${formatDate(cut)}.` };
    await this.prisma.$transaction(async (tx) => {
      for (const r of ready) {
        const date = new Date(`${r.billDate}T00:00:00Z`);
        const doc = await tx.doc.create({
          data: {
            companyId: ctx.companyId, docType: r.docType, docNo: r.docNo, docDate: date, fyCode: fyCode(date), status: 'APPROVED', convertState: 'NONE', kind: 'OPENING',
            ...(r.docType === 'TI' ? { customerId: r.partyId } : { vendorId: r.partyId }), partyName: r.partyName, partyGstin: r.gstin, refNo: r.billNo,
            dueDate: r.dueDate ? new Date(`${r.dueDate}T00:00:00Z`) : null, subject: 'Opening balance',
            grandTotal: r.amount, balanceDue: r.amount, data: { opening: true, billNo: r.billNo, cutOver: cut } as Prisma.InputJsonValue,
            approvedAt: new Date(), approvedById: ctx.user.id, createdById: ctx.user.id, updatedById: ctx.user.id,
          },
          include: { lines: true },
        });
        await this.ledger.post(tx, ctx, doc);
      }
    }, { timeout: 120_000 });
    const sum = (t: string) => money2(ready.filter((r) => r.docType === t).reduce((s, r) => s.add(r.amount), dec(0)));
    return { ...base, written: ready.length, note: `Receivable ₹${formatIndianNumber(sum('TI'), 2)} and payable ₹${formatIndianNumber(sum('PB'), 2)} brought in as at ${formatDate(cut)}.` };
  }

  // ── open documents as drafts ────────────────────────────────────────────
  private async documents(ctx: Ctx, type: string, rows: Row[], dryRun: boolean): Promise<ImportResult> {
    const form = DOC_FORMS[type]!;
    const { docs, bad } = groupDocRows(type, rows);
    type Ready = { ref: string; row: number; docDate: string; customerId?: string; vendorId?: string; fields: Record<string, unknown>; lines: LineInput[] };
    const ready: Ready[] = [];
    for (const d of docs) {
      const errors: string[] = [];
      const row = d.rows[0]!;
      if (await this.prisma.doc.findFirst({ where: { companyId: ctx.companyId, docType: type, data: { path: ['importRef'], equals: d.ref } }, select: { docNo: true } })) { bad.push({ row, errors: [`${d.ref}: already imported.`] }); continue; }
      let customerId: string | undefined, vendorId: string | undefined;
      if (d.party) {
        const p = await this.party(form.party === 'vendor' ? 'VENDOR' : 'CUSTOMER', d.party);
        if (!p) errors.push(`${d.ref}: no ${form.party} with code, GSTIN or name ${d.party}.`);
        else if (form.party === 'vendor') vendorId = p.id; else customerId = p.id;
      }
      const fields: Record<string, unknown> = { ...d.fields, importRef: d.ref };
      for (const [key, v] of Object.entries(d.refs)) {
        const [kind, val] = [v.slice(0, v.indexOf(':')), v.slice(v.indexOf(':') + 1)];
        const hit = kind === 'machine' ? await this.machine(val) : kind === 'warehouse' ? await this.store(val) : kind === 'item' ? await this.item(val) : null;
        if (!hit) errors.push(`${d.ref}: cannot find ${kind} ${val}.`); else fields[key] = hit.id;
      }
      const lines: LineInput[] = [];
      for (const l of d.lines) {
        const item = l.item ? await this.item(l.item) : null;
        if (l.item && !item) { errors.push(`${d.ref}: no item with code ${l.item}.`); continue; }
        const m = l.machine ? await this.machine(l.machine) : null;
        if (l.machine && !m) { errors.push(`${d.ref}: no machine with serial ${l.machine}.`); continue; }
        lines.push({ itemId: item?.id ?? null, description: l.description || item?.name || '', hsn: l.hsn ?? item?.hsnCode ?? null, uom: l.uom ?? 'NOS', qty: l.qty, rate: l.rate, discountPct: l.discountPct, taxRatePct: form.tax ? l.taxRatePct : '0', machineId: m?.id ?? null });
      }
      if (errors.length) bad.push({ row, errors }); else ready.push({ ref: d.ref, row, docDate: d.date, customerId, vendorId, fields, lines });
    }
    const base = { kind: `doc-${type}`, dryRun, total: rows.length, ready: ready.length, errors: sortErr(bad) };
    if (dryRun || bad.length) return { ...base, written: 0, note: bad.length && !dryRun ? 'Nothing was imported: fix the rows above and upload again.' : `${ready.length} ${DOC_TYPES[type]!.label}(s) ready.` };
    const created: { ref: string; id: string; docNo: string }[] = [];
    try {
      await this.prisma.$transaction(async (tx) => {
        for (const r of ready) {
          const doc = await this.engine.create(ctx, type, { docDate: r.docDate, customerId: r.customerId, vendorId: r.vendorId, fields: r.fields, lines: r.lines }, { tx: tx as Tx });
          created.push({ ref: r.ref, id: doc.id, docNo: doc.docNo });
        }
      }, { timeout: 300_000 });
    } catch (e) {
      throw new BusinessError(`Nothing was imported: ${(e as Error).message}`);
    }
    return { ...base, written: created.length, created, note: `${created.length} draft(s) created. Open each one, check it and submit.` };
  }

  // ── archive of this database's old tables ───────────────────────────────
  /**
   * Copies leads, quotations, sales orders, invoices and purchase orders from the pre-v2 tables into
   * the document engine as an archive (kind LEGACY): searchable and linked to the customer, never
   * posted, never in GST returns or sales. Run once; rows already copied are skipped.
   */
  async legacy(ctx: Ctx, dryRun: boolean) {
    assertPerm(ctx, 'settings:edit');
    const done = new Set((await this.prisma.doc.findMany({ where: { kind: 'LEGACY' }, select: { data: true } })).map((d) => String((d.data as { legacyId?: string } | null)?.legacyId)));
    const company = (cid: string | null) => cid ?? ctx.companyId;
    const plan: { table: string; type: string; id: string; no: string; companyId: string; date: Date; customerId?: string | null; vendorId?: string | null; partyName: string | null; status: string; total: Prisma.Decimal | number; lines: { description: string; qty: Prisma.Decimal; rate: Prisma.Decimal; total: Prisma.Decimal; uom?: string }[]; extra: Record<string, unknown> }[] = [];
    const [leads, quotes, orders, invoices, pos] = await Promise.all([
      this.prisma.lead.findMany({ where: {} }),
      this.prisma.quotation.findMany({ include: { lines: true, customer: { select: { companyName: true } } } }),
      this.prisma.salesOrder.findMany({ include: { lines: true, customer: { select: { companyName: true } } } }),
      this.prisma.invoice.findMany({ include: { lines: true, customer: { select: { companyName: true } } } }),
      this.prisma.purchaseOrder.findMany({ include: { lines: true, vendor: { select: { companyName: true } } } }),
    ]);
    for (const l of leads) plan.push({ table: 'Lead', type: 'LEAD', id: l.id, no: l.leadCode, companyId: company(l.companyId), date: l.createdAt, customerId: l.customerId, partyName: l.companyName, status: l.status === 'LOST' ? 'CANCELLED' : 'CLOSED', total: l.expectedValue ?? 0, lines: [], extra: { contactPerson: l.contactPerson, mobile: l.mobile, email: l.email, city: l.city, source: l.source, legacyStatus: l.status, notes: l.notes } });
    for (const q of quotes) plan.push({ table: 'Quotation', type: 'QTN', id: q.id, no: q.revisionNumber ? `${q.quotationNo}-R${q.revisionNumber}` : q.quotationNo, companyId: company(q.companyId), date: q.createdAt, customerId: q.customerId, partyName: q.customer?.companyName ?? null, status: 'CLOSED', total: q.totalAmount, lines: q.lines.map((x) => ({ description: x.description, qty: x.quantity, rate: x.unitPrice, total: x.lineTotal, uom: x.unit })), extra: { legacyStatus: q.status, type: q.type } });
    for (const s of orders) plan.push({ table: 'SalesOrder', type: 'SO', id: s.id, no: s.orderNo, companyId: company(s.companyId), date: s.orderDate, customerId: s.customerId, partyName: s.customer?.companyName ?? null, status: s.status === 'CANCELLED' ? 'CANCELLED' : 'CLOSED', total: s.totalAmount, lines: s.lines.map((x) => ({ description: x.description, qty: x.quantity, rate: x.unitPrice, total: x.lineTotal, uom: x.unit })), extra: { legacyStatus: s.status, customerPoNo: s.customerPoNo } });
    for (const i of invoices) plan.push({ table: 'Invoice', type: 'TI', id: i.id, no: i.invoiceNo, companyId: company(i.companyId), date: i.invoiceDate, customerId: i.customerId, partyName: i.customer?.companyName ?? null, status: i.status === 'CANCELLED' ? 'CANCELLED' : 'CLOSED', total: i.totalAmount, lines: i.lines.map((x) => ({ description: x.description, qty: x.quantity, rate: x.unitPrice, total: x.lineTotal })), extra: { legacyStatus: i.status, irn: i.irn, amountPaid: i.amountPaid.toString() } });
    for (const p of pos) plan.push({ table: 'PurchaseOrder', type: 'PO', id: p.id, no: p.poNo, companyId: company(p.companyId), date: p.orderDate, vendorId: p.vendorId, partyName: p.vendor?.companyName ?? null, status: p.status === 'CANCELLED' ? 'CANCELLED' : 'CLOSED', total: p.totalAmount, lines: p.lines.map((x) => ({ description: x.description, qty: x.quantity, rate: x.unitPrice, total: x.lineTotal, uom: x.unit })), extra: { legacyStatus: p.status } });
    const todo = plan.filter((p) => !done.has(p.id));
    const byTable = Object.fromEntries(['Lead', 'Quotation', 'SalesOrder', 'Invoice', 'PurchaseOrder'].map((t) => [t, { found: plan.filter((p) => p.table === t).length, toCopy: todo.filter((p) => p.table === t).length }]));
    if (dryRun) return { dryRun, byTable, written: 0 };
    let written = 0;
    await this.prisma.$transaction(async (tx) => {
      for (const p of todo) {
        await tx.doc.create({
          data: {
            companyId: p.companyId, docType: p.type, docNo: `L/${p.no}`.slice(0, 60), docDate: p.date, fyCode: fyCode(p.date), status: p.status, convertState: 'NONE', kind: 'LEGACY',
            customerId: p.customerId ?? null, vendorId: p.vendorId ?? null, partyName: p.partyName, subject: `Archive: ${p.table} ${p.no}`,
            grandTotal: p.total, balanceDue: 0, data: { legacyId: p.id, legacyTable: p.table, ...p.extra } as Prisma.InputJsonValue, createdById: ctx.user.id,
            lines: { create: p.lines.map((l, i) => ({ lineNo: i + 1, description: l.description, uom: l.uom ?? 'NOS', qty: l.qty, rate: l.rate, taxable: l.total, total: l.total })) },
          },
        });
        written++;
      }
    }, { timeout: 300_000 });
    await this.audit.log({ actorId: ctx.user.id, module: 'settings', action: 'IMPORT', entityType: 'Import:legacy', after: { written, byTable } });
    return { dryRun, byTable, written };
  }
}

/** The cut-over date from the request (YYYY-MM-DD), else today. */
const cutOverDate = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : todayIst());
const sortErr = (e: RowError[]) => e.sort((a, b) => a.row - b.row);
