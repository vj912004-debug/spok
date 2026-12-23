import Decimal from 'decimal.js';
import { dec, money, money2, type Numeric } from './money';
import { diffDays } from './dates';

/**
 * Finance rules: the chart of control accounts, the journal each document posts when approved,
 * trial balance, party ageing, GSTR-1 / GSTR-3B summaries and leave-day counting.
 * Pure and unit-tested; the API writes JournalEntry / JournalLine from these.
 */

export type AccountType = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'INCOME' | 'EXPENSE';
export type ChartAccount = { code: string; name: string; type: AccountType; key: string; group: string };

/** Control accounts every posting uses (systemKey = key). Users can add more under the same groups. */
export const CHART: ChartAccount[] = [
  { code: '1100', name: 'Bank', type: 'ASSET', key: 'BANK', group: 'Cash & bank' },
  { code: '1110', name: 'Cash', type: 'ASSET', key: 'CASH', group: 'Cash & bank' },
  { code: '1200', name: 'Sundry debtors', type: 'ASSET', key: 'DEBTORS', group: 'Current assets' },
  { code: '1300', name: 'GST input — CGST', type: 'ASSET', key: 'GST_IN_CGST', group: 'Duties & taxes' },
  { code: '1301', name: 'GST input — SGST', type: 'ASSET', key: 'GST_IN_SGST', group: 'Duties & taxes' },
  { code: '1302', name: 'GST input — IGST', type: 'ASSET', key: 'GST_IN_IGST', group: 'Duties & taxes' },
  { code: '1310', name: 'TDS receivable', type: 'ASSET', key: 'TDS_RECEIVABLE', group: 'Duties & taxes' },
  { code: '2100', name: 'Sundry creditors', type: 'LIABILITY', key: 'CREDITORS', group: 'Current liabilities' },
  { code: '2200', name: 'GST output — CGST', type: 'LIABILITY', key: 'GST_OUT_CGST', group: 'Duties & taxes' },
  { code: '2201', name: 'GST output — SGST', type: 'LIABILITY', key: 'GST_OUT_SGST', group: 'Duties & taxes' },
  { code: '2202', name: 'GST output — IGST', type: 'LIABILITY', key: 'GST_OUT_IGST', group: 'Duties & taxes' },
  { code: '2210', name: 'GST payable — reverse charge', type: 'LIABILITY', key: 'GST_RCM', group: 'Duties & taxes' },
  { code: '2300', name: 'TDS payable', type: 'LIABILITY', key: 'TDS_PAYABLE', group: 'Duties & taxes' },
  { code: '2400', name: 'Security deposits received (rental)', type: 'LIABILITY', key: 'DEPOSITS', group: 'Current liabilities' },
  { code: '3000', name: 'Capital account', type: 'EQUITY', key: 'CAPITAL', group: 'Capital' },
  { code: '4100', name: 'Sales — machines & spares', type: 'INCOME', key: 'SALES', group: 'Sales' },
  { code: '4200', name: 'Rent income — machines', type: 'INCOME', key: 'RENT_INCOME', group: 'Sales' },
  { code: '4300', name: 'Service income', type: 'INCOME', key: 'SERVICE_INCOME', group: 'Sales' },
  { code: '4310', name: 'AMC income', type: 'INCOME', key: 'AMC_INCOME', group: 'Sales' },
  { code: '4900', name: 'Other income (damage recovery etc.)', type: 'INCOME', key: 'OTHER_INCOME', group: 'Other income' },
  { code: '5100', name: 'Purchases', type: 'EXPENSE', key: 'PURCHASES', group: 'Purchases' },
  { code: '5200', name: 'Site expenses', type: 'EXPENSE', key: 'EXP_SITE', group: 'Direct expenses' },
  { code: '5210', name: 'Travel', type: 'EXPENSE', key: 'EXP_TRAVEL', group: 'Indirect expenses' },
  { code: '5220', name: 'Freight', type: 'EXPENSE', key: 'EXP_FREIGHT', group: 'Direct expenses' },
  { code: '5230', name: 'Office expenses', type: 'EXPENSE', key: 'EXP_OFFICE', group: 'Indirect expenses' },
  { code: '5290', name: 'Other expenses', type: 'EXPENSE', key: 'EXP_OTHER', group: 'Indirect expenses' },
  { code: '5900', name: 'Round off', type: 'EXPENSE', key: 'ROUND_OFF', group: 'Indirect expenses' },
];

/** Kinds that are not trade of the period: opening balances and the archive of the old system. Kept out of GST returns and sales figures. */
export const NON_TRADING_KINDS = ['OPENING', 'LEGACY'] as const;

export type CostCentre = 'MFG' | 'RENTAL' | 'SERVICE' | 'ADMIN';

/** A journal line: `key` is a control-account systemKey, `code` a ledger code (journal vouchers). */
export type Posting = {
  key?: string; code?: string; debit: string; credit: string; description?: string;
  partyType?: 'CUSTOMER' | 'VENDOR' | null; partyId?: string | null; costCentre?: CostCentre | null; machineId?: string | null;
};

export type PostLine = { taxable: Numeric; cgst: Numeric; sgst: Numeric; igst: Numeric; machineId?: string | null; description?: string | null; data?: Record<string, unknown> | null };
export type PostDoc = {
  docType: string; kind?: string | null; docNo: string;
  customerId?: string | null; vendorId?: string | null; machineId?: string | null;
  taxableTotal: Numeric; cgstTotal: Numeric; sgstTotal: Numeric; igstTotal: Numeric; roundOff?: Numeric; grandTotal: Numeric;
  tdsAmount?: Numeric; reverseCharge?: boolean; mode?: string | null;
  lines: PostLine[];
};

/** Document types that post to the ledger when approved (and reverse when an approved one is cancelled). */
export const POSTING_TYPES = ['TI', 'CN', 'DN', 'RCPT', 'PB', 'PDN', 'PAY', 'SD', 'EXP', 'JV'] as const;

const INCOME_BY_KIND: Record<string, string> = { RENT: 'RENT_INCOME', SERVICE: 'SERVICE_INCOME', AMC: 'AMC_INCOME', DAMAGE: 'OTHER_INCOME' };
const CENTRE_BY_KIND: Record<string, CostCentre> = { RENT: 'RENTAL', DAMAGE: 'RENTAL', SERVICE: 'SERVICE', AMC: 'SERVICE' };
const EXPENSE_BY_KIND: Record<string, string> = { SITE: 'EXP_SITE', TRAVEL: 'EXP_TRAVEL', FREIGHT: 'EXP_FREIGHT', OFFICE: 'EXP_OFFICE', OTHER: 'EXP_OTHER' };

export const incomeAccount = (kind?: string | null) => INCOME_BY_KIND[kind ?? ''] ?? 'SALES';
export const costCentreOf = (docType: string, kind?: string | null): CostCentre =>
  CENTRE_BY_KIND[kind ?? ''] ?? (['EXP', 'JV'].includes(docType) ? 'ADMIN' : 'MFG');
const cashOrBank = (mode?: string | null) => (mode === 'CASH' ? 'CASH' : 'BANK');

const P = (key: string, dr: Numeric, cr: Numeric, extra: Partial<Posting> = {}): Posting => ({ key, debit: money2(dr), credit: money2(cr), ...extra });

/** Income (or purchase) lines grouped by machine, so machine P&L can read the ledger. */
function byMachine(d: PostDoc): { machineId: string | null; amount: Decimal }[] {
  const m = new Map<string | null, Decimal>();
  for (const l of d.lines) {
    const k = l.machineId ?? d.machineId ?? null;
    m.set(k, (m.get(k) ?? new Decimal(0)).add(dec(l.taxable)));
  }
  // header taxable is authoritative (document discounts): put any difference on the first group
  const total = [...m.values()].reduce((s, v) => s.add(v), new Decimal(0));
  const diff = dec(d.taxableTotal).sub(total);
  if (!m.size) m.set(d.machineId ?? null, new Decimal(0));
  if (!diff.isZero()) { const k = [...m.keys()][0]!; m.set(k, m.get(k)!.add(diff)); }
  return [...m.entries()].filter(([, v]) => !v.isZero()).map(([machineId, amount]) => ({ machineId, amount }));
}

function taxes(d: PostDoc, side: 'OUT' | 'IN') {
  return [['CGST', d.cgstTotal], ['SGST', d.sgstTotal], ['IGST', d.igstTotal]].filter(([, v]) => !dec(v as Numeric).isZero()).map(([n, v]) => ({ key: `GST_${side}_${n}`, amount: dec(v as Numeric) }));
}

/** Put the rounding difference (under ₹1) on Round off; a bigger difference is an error. */
function balance(lines: Posting[], docNo: string): Posting[] {
  const dr = lines.reduce((s, l) => s.add(dec(l.debit)), new Decimal(0));
  const cr = lines.reduce((s, l) => s.add(dec(l.credit)), new Decimal(0));
  const diff = money(dr.sub(cr));
  if (diff.isZero()) return lines.filter((l) => !(dec(l.debit).isZero() && dec(l.credit).isZero()));
  if (diff.abs().gte(1)) throw new Error(`${docNo}: posting does not balance (debit ${money2(dr)}, credit ${money2(cr)}).`);
  return [...lines, diff.gt(0) ? P('ROUND_OFF', 0, diff) : P('ROUND_OFF', diff.neg(), 0)].filter((l) => !(dec(l.debit).isZero() && dec(l.credit).isZero()));
}

/** The journal a document posts when it is approved. */
export function postingFor(d: PostDoc): Posting[] {
  const cust = { partyType: 'CUSTOMER' as const, partyId: d.customerId ?? null };
  const vend = { partyType: 'VENDOR' as const, partyId: d.vendorId ?? null };
  const centre = costCentreOf(d.docType, d.kind);
  const tds = dec(d.tdsAmount);
  // Archived history from the old system: never posted.
  if (d.kind === 'LEGACY') return [];
  // Opening balances brought in by the import tool: the party balance against the capital account, no income or GST.
  if (d.kind === 'OPENING') {
    const amt = dec(d.grandTotal);
    if (d.docType === 'TI' || d.docType === 'DN') return balance([P('DEBTORS', amt, 0, cust), P('CAPITAL', 0, amt, { description: 'Opening balance' })], d.docNo);
    if (d.docType === 'PB') return balance([P('CAPITAL', amt, 0, { description: 'Opening balance' }), P('CREDITORS', 0, amt, vend)], d.docNo);
  }
  switch (d.docType) {
    case 'TI': case 'DN': case 'CN': {
      const sign = d.docType === 'CN' ? -1 : 1;
      const side = (amt: Decimal, isDebit: boolean) => ((sign > 0) === isDebit ? [amt, 0] : [0, amt]) as [Numeric, Numeric];
      const lines: Posting[] = [P('DEBTORS', ...side(dec(d.grandTotal), true), { ...cust, costCentre: centre })];
      for (const g of byMachine(d)) lines.push(P(incomeAccount(d.kind), ...side(g.amount, false), { costCentre: centre, machineId: g.machineId }));
      for (const t of taxes(d, 'OUT')) lines.push(P(t.key, ...side(t.amount, false)));
      return balance(lines, d.docNo);
    }
    case 'PB': case 'PDN': {
      const sign = d.docType === 'PDN' ? -1 : 1;
      const side = (amt: Decimal, isDebit: boolean) => ((sign > 0) === isDebit ? [amt, 0] : [0, amt]) as [Numeric, Numeric];
      const lines: Posting[] = [];
      for (const g of byMachine(d)) lines.push(P('PURCHASES', ...side(g.amount, true), { costCentre: centre, machineId: g.machineId }));
      for (const t of taxes(d, 'IN')) lines.push(P(t.key, ...side(t.amount, true)));
      if (d.reverseCharge) {
        const tax = taxes(d, 'IN').reduce((s, t) => s.add(t.amount), new Decimal(0));
        if (!tax.isZero()) lines.push(P('GST_RCM', ...side(tax, false)));
      }
      lines.push(P('CREDITORS', ...side(dec(d.grandTotal), false), vend));
      return balance(lines, d.docNo);
    }
    case 'RCPT':
      return balance([
        P(cashOrBank(d.mode), d.grandTotal, 0),
        P('TDS_RECEIVABLE', tds, 0),
        P('DEBTORS', 0, dec(d.grandTotal).add(tds), cust),
      ], d.docNo);
    case 'PAY':
      return balance([
        P('CREDITORS', dec(d.grandTotal).add(tds), 0, vend),
        P(cashOrBank(d.mode), 0, d.grandTotal),
        P('TDS_PAYABLE', 0, tds),
      ], d.docNo);
    case 'SD': {
      const amt = dec(d.grandTotal);
      if (d.kind === 'REFUNDED') return balance([P('DEPOSITS', amt, 0, cust), P(cashOrBank(d.mode), 0, amt)], d.docNo);
      if (d.kind === 'ADJUSTED') return balance([P('DEPOSITS', amt, 0, cust), P('DEBTORS', 0, amt, cust)], d.docNo);
      return balance([P(cashOrBank(d.mode), amt, 0), P('DEPOSITS', 0, amt, { ...cust, costCentre: 'RENTAL' })], d.docNo);
    }
    case 'EXP': {
      const lines: Posting[] = [];
      for (const g of byMachine(d)) lines.push(P(EXPENSE_BY_KIND[d.kind ?? ''] ?? 'EXP_OTHER', g.amount, 0, { costCentre: g.machineId ? 'SERVICE' : 'ADMIN', machineId: g.machineId }));
      for (const t of taxes(d, 'IN')) lines.push(P(t.key, t.amount, 0));
      lines.push(P(cashOrBank(d.mode ?? 'CASH'), 0, d.grandTotal));
      return balance(lines, d.docNo);
    }
    case 'JV': {
      const lines = d.lines.map((l, i): Posting => {
        const data = l.data ?? {};
        const code = String(data.account ?? '').trim();
        if (!code) throw new Error(`Line ${i + 1}: enter the ledger code.`);
        const dr = dec(data.debit as Numeric), cr = dec(data.credit as Numeric);
        if (dr.lt(0) || cr.lt(0) || (dr.isZero() === cr.isZero())) throw new Error(`Line ${i + 1}: enter either a debit or a credit.`);
        return { code, debit: money2(dr), credit: money2(cr), description: l.description ?? undefined, machineId: l.machineId ?? null, costCentre: 'ADMIN' };
      });
      if (lines.length < 2) throw new Error('A journal voucher needs at least two entries.');
      const dr = lines.reduce((s, l) => s.add(dec(l.debit)), new Decimal(0));
      const cr = lines.reduce((s, l) => s.add(dec(l.credit)), new Decimal(0));
      if (!money(dr).eq(money(cr))) throw new Error(`Debits ${money2(dr)} and credits ${money2(cr)} must be equal.`);
      return lines;
    }
    default:
      return [];
  }
}

/** Reverse a posting (cancelled document): swap debit and credit. */
export const reversePosting = (lines: Posting[]): Posting[] => lines.map((l) => ({ ...l, debit: l.credit, credit: l.debit }));

// ── reports ────────────────────────────────────────────────────────────────

export type TbRow = { code: string; name: string; type: AccountType; debit: string; credit: string; balance: string; side: 'Dr' | 'Cr' };

/** Trial balance from account totals; debit-nature accounts show Dr balances. */
export function trialBalance(rows: { code: string; name: string; type: AccountType; debit: Numeric; credit: Numeric }[]) {
  let dr = new Decimal(0), cr = new Decimal(0);
  const out: TbRow[] = rows.map((r): TbRow => {
    const net = dec(r.debit).sub(dec(r.credit));
    if (net.gt(0)) dr = dr.add(net); else cr = cr.add(net.neg());
    return { code: r.code, name: r.name, type: r.type, debit: money2(r.debit), credit: money2(r.credit), balance: money2(net.abs()), side: net.gte(0) ? 'Dr' : 'Cr' };
  }).filter((r) => !(dec(r.debit).isZero() && dec(r.credit).isZero())).sort((a, b) => a.code.localeCompare(b.code));
  return { rows: out, totalDebit: money2(dr), totalCredit: money2(cr), balanced: money(dr).eq(money(cr)) };
}

/** Profit and loss from a trial balance: income − expenses, by account. */
export function profitAndLoss(rows: TbRow[]) {
  const signed = (r: TbRow) => dec(r.balance).mul(r.side === 'Cr' ? 1 : -1);
  const income = rows.filter((r) => r.type === 'INCOME');
  const expense = rows.filter((r) => r.type === 'EXPENSE');
  const ti = income.reduce((s, r) => s.add(signed(r)), new Decimal(0));
  const te = expense.reduce((s, r) => s.sub(signed(r)), new Decimal(0));
  return { income: income.map((r) => ({ code: r.code, name: r.name, amount: money2(signed(r)) })), expense: expense.map((r) => ({ code: r.code, name: r.name, amount: money2(signed(r).neg()) })), totalIncome: money2(ti), totalExpense: money2(te), profit: money2(ti.sub(te)) };
}

export type BalanceSheetLine = { code: string; name: string; amount: string };

/**
 * Balance sheet from cumulative account balances up to a date.
 * Assets use the debit balance; liabilities and equity use the credit balance.
 * Income less expenses accumulated to that date is shown with equity as retained result,
 * because no year-end closing entry transfers it to capital.
 */
export function balanceSheet(rows: { code: string; name: string; type: AccountType; debit: Numeric; credit: Numeric }[]) {
  const line = (r: (typeof rows)[number], creditNature: boolean): BalanceSheetLine => {
    const net = dec(r.debit).sub(dec(r.credit));
    return { code: r.code, name: r.name, amount: money2(creditNature ? net.neg() : net) };
  };
  const nonZero = (l: BalanceSheetLine) => !dec(l.amount).isZero();
  const byCode = (a: BalanceSheetLine, b: BalanceSheetLine) => a.code.localeCompare(b.code);
  const assets = rows.filter((r) => r.type === 'ASSET').map((r) => line(r, false)).filter(nonZero).sort(byCode);
  const liabilities = rows.filter((r) => r.type === 'LIABILITY').map((r) => line(r, true)).filter(nonZero).sort(byCode);
  const equity = rows.filter((r) => r.type === 'EQUITY').map((r) => line(r, true)).filter(nonZero).sort(byCode);
  const total = (ls: BalanceSheetLine[]) => ls.reduce((s, l) => s.add(dec(l.amount)), new Decimal(0));
  const income = rows.filter((r) => r.type === 'INCOME').reduce((s, r) => s.add(dec(r.credit)).sub(dec(r.debit)), new Decimal(0));
  const expense = rows.filter((r) => r.type === 'EXPENSE').reduce((s, r) => s.add(dec(r.debit)).sub(dec(r.credit)), new Decimal(0));
  const result = income.sub(expense);
  const totalAssets = total(assets);
  const totalLiabilities = total(liabilities);
  const totalEquity = total(equity);
  const liabilitiesAndEquity = totalLiabilities.add(totalEquity).add(result);
  const difference = totalAssets.sub(liabilitiesAndEquity);
  return {
    assets, liabilities, equity,
    totalAssets: money2(totalAssets),
    totalLiabilities: money2(totalLiabilities),
    totalEquity: money2(totalEquity),
    retainedResult: money2(result),
    totalLiabilitiesAndEquity: money2(liabilitiesAndEquity),
    difference: money2(difference),
    balanced: money(difference).isZero(),
  };
}

/** Cash and bank movement for a period, grouped by the source document type of each posting. */
export function cashMovement(lines: { source: string; debit: Numeric; credit: Numeric }[]) {
  const groups = new Map<string, { inflow: Decimal; outflow: Decimal }>();
  for (const l of lines) {
    const g = groups.get(l.source) ?? { inflow: new Decimal(0), outflow: new Decimal(0) };
    g.inflow = g.inflow.add(dec(l.debit));
    g.outflow = g.outflow.add(dec(l.credit));
    groups.set(l.source, g);
  }
  const rows = [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([source, g]) => ({
    source, inflow: money2(g.inflow), outflow: money2(g.outflow), net: money2(g.inflow.sub(g.outflow)),
  }));
  const inflow = rows.reduce((s, r) => s.add(dec(r.inflow)), new Decimal(0));
  const outflow = rows.reduce((s, r) => s.add(dec(r.outflow)), new Decimal(0));
  return { rows, inflow: money2(inflow), outflow: money2(outflow), net: money2(inflow.sub(outflow)) };
}

export const AGEING_BUCKETS = ['0-30', '31-60', '61-90', '91-180', '180+'] as const;

/** Ageing of open items by days past their due date (or document date). */
export function ageing(items: { partyId: string; party: string; docNo: string; date: string; due?: string | null; balance: Numeric }[], asOf: string) {
  const parties = new Map<string, { partyId: string; party: string; buckets: Decimal[]; total: Decimal; items: number; oldest: number }>();
  for (const it of items) {
    const bal = dec(it.balance);
    if (bal.isZero()) continue;
    const days = Math.max(0, diffDays(it.due ?? it.date, asOf));
    const b = days <= 30 ? 0 : days <= 60 ? 1 : days <= 90 ? 2 : days <= 180 ? 3 : 4;
    const p = parties.get(it.partyId) ?? { partyId: it.partyId, party: it.party, buckets: AGEING_BUCKETS.map(() => new Decimal(0)), total: new Decimal(0), items: 0, oldest: 0 };
    p.buckets[b] = p.buckets[b]!.add(bal); p.total = p.total.add(bal); p.items++; p.oldest = Math.max(p.oldest, days);
    parties.set(it.partyId, p);
  }
  const rows = [...parties.values()].sort((a, b) => b.total.cmp(a.total)).map((p) => ({ partyId: p.partyId, party: p.party, buckets: p.buckets.map(money2), total: money2(p.total), items: p.items, oldestDays: p.oldest }));
  const totals = AGEING_BUCKETS.map((_, i) => money2(rows.reduce((s, r) => s.add(dec(r.buckets[i])), new Decimal(0))));
  return { buckets: [...AGEING_BUCKETS], rows, totals, total: money2(rows.reduce((s, r) => s.add(dec(r.total)), new Decimal(0))) };
}

// ── GST returns ────────────────────────────────────────────────────────────

export type GstDoc = {
  docType: 'TI' | 'CN' | 'DN' | 'PB' | 'PDN'; docNo: string; docDate: string; partyGstin?: string | null; partyName?: string | null; placeOfSupply: string;
  reverseCharge?: boolean; grandTotal: Numeric;
  lines: { hsn?: string | null; uom?: string | null; qty?: Numeric; taxRatePct: Numeric; taxable: Numeric; cgst: Numeric; sgst: Numeric; igst: Numeric }[];
};

const sumLines = (ls: GstDoc['lines'], k: 'taxable' | 'cgst' | 'sgst' | 'igst') => ls.reduce((s, l) => s.add(dec(l[k])), new Decimal(0));
const tot = () => ({ taxable: new Decimal(0), cgst: new Decimal(0), sgst: new Decimal(0), igst: new Decimal(0) });
type Tot = ReturnType<typeof tot>;
const addTo = (t: Tot, l: { taxable: Numeric; cgst: Numeric; sgst: Numeric; igst: Numeric }, sign = 1) => {
  t.taxable = t.taxable.add(dec(l.taxable).mul(sign)); t.cgst = t.cgst.add(dec(l.cgst).mul(sign)); t.sgst = t.sgst.add(dec(l.sgst).mul(sign)); t.igst = t.igst.add(dec(l.igst).mul(sign));
};
const out = (t: Tot) => ({ taxable: money2(t.taxable), cgst: money2(t.cgst), sgst: money2(t.sgst), igst: money2(t.igst), tax: money2(t.cgst.add(t.sgst).add(t.igst)) });

/** B2CL: inter-state supply to an unregistered buyer above this invoice value goes invoice-wise. */
export const B2CL_LIMIT = '100000';

/**
 * GSTR-1 for a month: B2B invoice-wise (registered buyers), B2CL (large inter-state to unregistered),
 * B2CS by place of supply and rate, credit / debit notes (CDNR / CDNUR) and the HSN summary.
 */
export function gstr1(docs: GstDoc[], supplierState: string) {
  const b2b: { gstin: string; party: string; docNo: string; docDate: string; value: string; pos: string; reverseCharge: boolean; rates: { rate: string; taxable: string; cgst: string; sgst: string; igst: string }[] }[] = [];
  const b2cl: typeof b2b = [];
  const b2cs = new Map<string, Tot & { pos: string; rate: string }>();
  const cdn: { kind: 'CN' | 'DN'; registered: boolean; gstin: string | null; party: string; docNo: string; docDate: string; value: string; taxable: string; tax: string }[] = [];
  const hsn = new Map<string, Tot & { hsn: string; uom: string; qty: Decimal; rate: string }>();
  for (const d of docs) {
    if (!['TI', 'CN', 'DN'].includes(d.docType)) continue;
    const registered = !!d.partyGstin;
    const sign = d.docType === 'CN' ? -1 : 1;
    for (const l of d.lines) {
      const key = `${l.hsn ?? '—'}|${dec(l.taxRatePct).toString()}`;
      const h = hsn.get(key) ?? { ...tot(), hsn: l.hsn ?? '—', uom: l.uom ?? 'NOS', qty: new Decimal(0), rate: dec(l.taxRatePct).toString() };
      addTo(h, l, sign); h.qty = h.qty.add(dec(l.qty).mul(sign)); hsn.set(key, h);
    }
    if (d.docType !== 'TI') {
      cdn.push({ kind: d.docType as 'CN' | 'DN', registered, gstin: d.partyGstin ?? null, party: d.partyName ?? '', docNo: d.docNo, docDate: d.docDate, value: money2(d.grandTotal), taxable: money2(sumLines(d.lines, 'taxable')), tax: money2(sumLines(d.lines, 'cgst').add(sumLines(d.lines, 'sgst')).add(sumLines(d.lines, 'igst'))) });
      continue;
    }
    const byRate = new Map<string, Tot>();
    for (const l of d.lines) { const r = dec(l.taxRatePct).toString(); const t = byRate.get(r) ?? tot(); addTo(t, l); byRate.set(r, t); }
    const rates = [...byRate.entries()].map(([rate, t]) => ({ rate, ...out(t) }));
    const row = { gstin: d.partyGstin ?? '', party: d.partyName ?? '', docNo: d.docNo, docDate: d.docDate, value: money2(d.grandTotal), pos: d.placeOfSupply, reverseCharge: !!d.reverseCharge, rates };
    if (registered) b2b.push(row);
    else if (d.placeOfSupply !== supplierState && dec(d.grandTotal).gt(B2CL_LIMIT)) b2cl.push(row);
    else for (const [rate, t] of byRate) {
      const k = `${d.placeOfSupply}|${rate}`;
      const c = b2cs.get(k) ?? { ...tot(), pos: d.placeOfSupply, rate };
      addTo(c, t); b2cs.set(k, c);
    }
  }
  const all = tot();
  for (const h of hsn.values()) addTo(all, h);
  return {
    b2b, b2cl,
    b2cs: [...b2cs.values()].map((c) => ({ pos: c.pos, rate: c.rate, ...out(c) })),
    cdn,
    hsn: [...hsn.values()].sort((a, b) => a.hsn.localeCompare(b.hsn)).map((h) => ({ hsn: h.hsn, uom: h.uom, qty: h.qty.toFixed(3), rate: h.rate, ...out(h) })),
    total: out(all),
    counts: { b2b: b2b.length, b2cl: b2cl.length, cdn: cdn.length },
  };
}

/**
 * GSTR-3B for a month: 3.1(a) outward taxable, 3.1(d) inward under reverse charge, 4(A) ITC on
 * purchases (net of purchase debit notes), and the cash payable after ITC (simple set-off:
 * IGST credit first against IGST, then CGST, then SGST; CGST/SGST credit against their own head
 * then IGST — the order in section 49A/49B).
 */
export function gstr3b(sales: GstDoc[], purchases: GstDoc[]) {
  const outward = tot(), rcm = tot(), itc = tot();
  for (const d of sales) for (const l of d.lines) addTo(outward, l, d.docType === 'CN' ? -1 : 1);
  for (const d of purchases) for (const l of d.lines) {
    const sign = d.docType === 'PDN' ? -1 : 1;
    addTo(itc, l, sign);
    if (d.reverseCharge) addTo(rcm, l, sign);
  }
  // ITC is set off against tax on outward supplies only; reverse-charge tax is paid in cash
  let lI = outward.igst, lC = outward.cgst, lS = outward.sgst;
  let cI = itc.igst, cC = itc.cgst, cS = itc.sgst;
  const use = (credit: Decimal, liab: Decimal) => { const u = Decimal.min(credit, Decimal.max(liab, 0)); return [credit.sub(u), liab.sub(u)] as const; };
  [cI, lI] = use(cI, lI); [cI, lC] = use(cI, lC); [cI, lS] = use(cI, lS);
  [cC, lC] = use(cC, lC); [cC, lI] = use(cC, lI);
  [cS, lS] = use(cS, lS); [cS, lI] = use(cS, lI);
  const cash = { igst: Decimal.max(lI, 0).add(rcm.igst), cgst: Decimal.max(lC, 0).add(rcm.cgst), sgst: Decimal.max(lS, 0).add(rcm.sgst) };
  return {
    outward: out(outward), reverseCharge: out(rcm), itc: out(itc),
    cashPayable: { igst: money2(cash.igst), cgst: money2(cash.cgst), sgst: money2(cash.sgst), total: money2(cash.igst.add(cash.cgst).add(cash.sgst)) },
    creditCarriedForward: { igst: money2(cI), cgst: money2(cC), sgst: money2(cS) },
  };
}

// ── HR basics ──────────────────────────────────────────────────────────────

/** Leave days between two dates, inclusive, skipping Sundays and the given holidays; half day = 0.5. */
export function leaveDays(from: string, to: string, opts: { holidays?: string[]; halfDay?: boolean } = {}): number {
  if (to < from) throw new Error('The leave cannot end before it starts.');
  const hol = new Set(opts.holidays ?? []);
  let n = 0;
  for (let d = new Date(`${from}T00:00:00Z`); d <= new Date(`${to}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    if (d.getUTCDay() !== 0 && !hol.has(iso)) n++;
  }
  return opts.halfDay ? (n ? n - 0.5 : 0) : n;
}

/** Monthly attendance summary: present, half days (0.5), leave, absent; Sundays are weekly off. */
export function attendanceSummary(records: { date: string; status: string }[]) {
  const s = { present: 0, halfDay: 0, leave: 0, absent: 0, onDuty: 0, days: 0 };
  for (const r of records) {
    if (r.status === 'PRESENT') s.present++;
    else if (r.status === 'HALF_DAY') s.halfDay++;
    else if (r.status === 'LEAVE') s.leave++;
    else if (r.status === 'ON_DUTY') s.onDuty++;
    else if (r.status === 'ABSENT') s.absent++;
  }
  s.days = s.present + s.onDuty + s.halfDay * 0.5 + s.leave;
  return s;
}
