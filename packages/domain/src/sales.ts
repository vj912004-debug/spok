import Decimal from 'decimal.js';
import { DomainError } from './errors';

/**
 * Sales & CRM rules (Phase 2). Pure functions: the API calls them from engine hooks.
 * All money is Decimal and comes back as 2-decimal strings.
 */
const D = (v: Decimal.Value | null | undefined) => new Decimal(v ?? 0);
const m2 = (v: Decimal) => v.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2);

// ── customer PO compared with the approved quotation ───────────────────────
export type CompareLine = {
  id: string;
  sourceLineId?: string | null;
  itemId?: string | null;
  description: string;
  qty: Decimal.Value;
  rate: Decimal.Value;
  discountPct?: Decimal.Value | null;
  taxRatePct?: Decimal.Value | null;
};
export type PoDifference = { line: string; field: 'Quantity' | 'Rate' | 'Tax' | 'Description' | 'Missing on PO' | 'Not on quotation'; quotation: string; po: string };
export type PoComparison = { quotationNo: string; differences: PoDifference[]; matched: boolean };

const netRate = (l: CompareLine) => D(l.rate).mul(new Decimal(100).sub(D(l.discountPct))).div(100);
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

/** Differences between a customer PO and the quotation it was made from. */
export function comparePoWithQuotation(quotationNo: string, quotation: CompareLine[], po: CompareLine[]): PoComparison {
  const differences: PoDifference[] = [];
  const used = new Set<string>();
  for (const q of quotation) {
    const p = po.find((x) => !used.has(x.id) && x.sourceLineId === q.id)
      ?? po.find((x) => !used.has(x.id) && q.itemId && x.itemId === q.itemId)
      ?? po.find((x) => !used.has(x.id) && norm(x.description) === norm(q.description));
    if (!p) {
      differences.push({ line: q.description, field: 'Missing on PO', quotation: D(q.qty).toString(), po: '—' });
      continue;
    }
    used.add(p.id);
    if (!D(p.qty).eq(D(q.qty))) differences.push({ line: q.description, field: 'Quantity', quotation: D(q.qty).toString(), po: D(p.qty).toString() });
    if (!netRate(p).toDecimalPlaces(2).eq(netRate(q).toDecimalPlaces(2))) differences.push({ line: q.description, field: 'Rate', quotation: m2(netRate(q)), po: m2(netRate(p)) });
    if (!D(p.taxRatePct).eq(D(q.taxRatePct))) differences.push({ line: q.description, field: 'Tax', quotation: `${D(q.taxRatePct).toString()}%`, po: `${D(p.taxRatePct).toString()}%` });
    if (norm(p.description) !== norm(q.description)) differences.push({ line: q.description, field: 'Description', quotation: q.description, po: p.description });
  }
  for (const p of po) {
    if (!used.has(p.id)) differences.push({ line: p.description, field: 'Not on quotation', quotation: '—', po: D(p.qty).toString() });
  }
  return { quotationNo, differences, matched: differences.length === 0 };
}

// ── credit limit ────────────────────────────────────────────────────────────
export type CreditMode = 'WARN' | 'BLOCK' | 'OFF';
export type CreditResult = {
  /** NONE = within limit (or no limit / check off); APPROVAL = WARN mode over limit; BLOCK = refuse */
  action: 'NONE' | 'APPROVAL' | 'BLOCK';
  limit: string;
  exposure: string;
  available: string;
  message: string | null;
};

/**
 * Exposure = unpaid invoices + open (not yet invoiced) orders + this order − unadjusted advances.
 * A credit limit of 0 means "no limit set".
 */
export function creditCheck(input: {
  creditLimit: Decimal.Value | null | undefined;
  outstanding: Decimal.Value; // unpaid balance on approved invoices
  openOrders?: Decimal.Value; // approved orders not yet invoiced (excluding this one)
  unadjustedAdvances?: Decimal.Value; // money received and not yet set against an invoice
  orderValue: Decimal.Value; // this order
  mode: CreditMode | string;
}): CreditResult {
  const limit = D(input.creditLimit);
  const exposure = D(input.outstanding).add(D(input.openOrders)).add(D(input.orderValue)).sub(D(input.unadjustedAdvances));
  const available = limit.sub(exposure.sub(D(input.orderValue)));
  const base = { limit: m2(limit), exposure: m2(exposure), available: m2(Decimal.max(0, available)) };
  const mode = String(input.mode).toUpperCase();
  if (mode === 'OFF' || limit.lte(0) || exposure.lte(limit)) return { action: 'NONE', ...base, message: null };
  const over = exposure.sub(limit);
  const message = `Credit limit ₹${formatInr(limit)} exceeded by ₹${formatInr(over)} (exposure ₹${formatInr(exposure)}).`;
  return { action: mode === 'BLOCK' ? 'BLOCK' : 'APPROVAL', ...base, message };
}

function formatInr(v: Decimal) {
  const [i, f] = v.toDecimalPlaces(2).toFixed(2).split('.') as [string, string];
  const neg = i.startsWith('-');
  const s = neg ? i.slice(1) : i;
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${neg ? '-' : ''}${rest ? `${rest},` : ''}${last3}.${f}`;
}

// ── advance adjustment ──────────────────────────────────────────────────────
export type OpenCredit = { id: string; unadjusted: Decimal.Value; date?: string };
export type Allocation = { id: string; amount: string };

/**
 * Sets advances (oldest first) against an invoice up to its total.
 * Returns what to take from each receipt, the total adjusted and the invoice balance left.
 */
export function adjustAdvances(invoiceTotal: Decimal.Value, advances: OpenCredit[]): { allocations: Allocation[]; adjusted: string; balanceDue: string } {
  let left = D(invoiceTotal);
  const allocations: Allocation[] = [];
  const sorted = [...advances].sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''));
  for (const a of sorted) {
    if (left.lte(0)) break;
    const take = Decimal.min(left, D(a.unadjusted));
    if (take.lte(0)) continue;
    allocations.push({ id: a.id, amount: m2(take) });
    left = left.sub(take);
  }
  const adjusted = D(invoiceTotal).sub(left);
  return { allocations, adjusted: m2(adjusted), balanceDue: m2(Decimal.max(0, left)) };
}

// ── receipt allocation ──────────────────────────────────────────────────────
export type OpenInvoice = { id: string; balanceDue: Decimal.Value; date?: string };

/**
 * Allocates a receipt to invoices. Explicit allocations are checked (no invoice over-paid,
 * total within the receipt); without them the money goes to the given invoices oldest first.
 * What is left stays "on account".
 */
export function allocateReceipt(
  amount: Decimal.Value,
  invoices: OpenInvoice[],
  explicit?: { id: string; amount: Decimal.Value }[],
): { allocations: Allocation[]; allocated: string; onAccount: string } {
  const total = D(amount);
  const allocations: Allocation[] = [];
  if (explicit?.length) {
    let sum = new Decimal(0);
    for (const e of explicit) {
      const inv = invoices.find((i) => i.id === e.id);
      if (!inv) throw new DomainError('An allocation names an invoice that is not open for this customer.');
      const a = D(e.amount);
      if (a.lte(0)) throw new DomainError('Allocated amounts must be more than zero.');
      if (a.gt(D(inv.balanceDue))) throw new DomainError(`₹${formatInr(a)} is more than the ₹${formatInr(D(inv.balanceDue))} still due on an invoice.`);
      sum = sum.add(a);
      allocations.push({ id: e.id, amount: m2(a) });
    }
    if (sum.gt(total)) throw new DomainError(`Allocations (₹${formatInr(sum)}) are more than the receipt (₹${formatInr(total)}).`);
    return { allocations, allocated: m2(sum), onAccount: m2(total.sub(sum)) };
  }
  let left = total;
  const sorted = [...invoices].sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''));
  for (const inv of sorted) {
    if (left.lte(0)) break;
    const take = Decimal.min(left, D(inv.balanceDue));
    if (take.lte(0)) continue;
    allocations.push({ id: inv.id, amount: m2(take) });
    left = left.sub(take);
  }
  return { allocations, allocated: m2(total.sub(left)), onAccount: m2(left) };
}

// ── proforma rule ───────────────────────────────────────────────────────────
/** True when every order line has been invoiced in full (cancelled invoices already excluded). */
export function isFullyInvoiced(orderLines: { id: string; qty: Decimal.Value }[], invoicedByLine: Record<string, Decimal.Value>): boolean {
  if (!orderLines.length) return false;
  return orderLines.every((l) => D(invoicedByLine[l.id]).gte(D(l.qty)));
}

/** Refuses a proforma against a sales order that is already fully invoiced. */
export function assertProformaAllowed(orderNo: string, orderLines: { id: string; qty: Decimal.Value }[], invoicedByLine: Record<string, Decimal.Value>) {
  if (isFullyInvoiced(orderLines, invoicedByLine)) {
    throw new DomainError(`Sales order ${orderNo} is fully invoiced, so no further proforma invoice can be made against it.`);
  }
}

// ── CRM ─────────────────────────────────────────────────────────────────────
export const LEAD_STAGES = [
  { value: 'NEW', label: 'New' },
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'QUALIFIED', label: 'Qualified' },
  { value: 'ENQUIRY', label: 'Enquiry raised' },
  { value: 'LOST', label: 'Lost / junk' },
] as const;
export const LEAD_STAGE_CODES = LEAD_STAGES.map((s) => s.value) as string[];

export function canMoveLead(from: string | null | undefined, to: string): string | null {
  if (!LEAD_STAGE_CODES.includes(to)) return 'Unknown lead stage.';
  if ((from ?? 'NEW') === 'ENQUIRY' && to !== 'ENQUIRY') return 'This lead already has an enquiry; work it from the enquiry.';
  if (to === 'ENQUIRY') return 'A lead moves to "Enquiry raised" by converting it to an enquiry.';
  return null;
}

const dayNum = (iso: string) => Math.floor(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86400000);

/** Date a quotation needs chasing: its date (or last follow-up) + N days. ISO in, ISO out. */
export function quoteFollowUpDate(quoteDateIso: string, days: number, lastFollowUpIso?: string | null): string {
  const base = lastFollowUpIso && lastFollowUpIso > quoteDateIso ? lastFollowUpIso : quoteDateIso;
  const d = new Date((dayNum(base) + Math.max(0, days)) * 86400000);
  return d.toISOString().slice(0, 10);
}

export function isDue(dueIso: string | null | undefined, todayIso: string): boolean {
  return !!dueIso && dueIso.slice(0, 10) <= todayIso;
}

/** Lost-reason validation for quotations / enquiries. */
export function validateLost(input: { reason?: string | null; remarks?: string | null }, allowed: string[]): string | null {
  if (!input.reason || !allowed.includes(input.reason)) return 'Choose why it was lost.';
  if (input.reason === 'OTHER' && (!input.remarks || input.remarks.trim().length < 5)) return 'Describe the reason (at least 5 characters).';
  return null;
}

// ── IndiaMART / lead import ────────────────────────────────────────────────
export type LeadRow = { name?: string; company?: string; phone?: string; email?: string; city?: string; requirement?: string; date?: string; ref?: string };

export const normalisePhone = (p?: string | null) => {
  const digits = (p ?? '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
};

/**
 * Cleans imported lead rows (IndiaMART "Lead Manager" export or our template):
 * a phone or e-mail is required; duplicates (same phone or e-mail, in the file or already
 * known) are skipped.
 */
export function cleanLeadRows(rows: LeadRow[], known: { phones: string[]; emails: string[] }) {
  const phones = new Set(known.phones.map(normalisePhone).filter(Boolean));
  const emails = new Set(known.emails.map((e) => e.toLowerCase()));
  const ok: (LeadRow & { row: number })[] = [];
  const skipped: { row: number; reason: string }[] = [];
  rows.forEach((r, i) => {
    const row = i + 2;
    const phone = normalisePhone(r.phone);
    const email = (r.email ?? '').trim().toLowerCase();
    if (!phone && !email) return skipped.push({ row, reason: 'No phone or e-mail' });
    if (phone && phone.length !== 10) return skipped.push({ row, reason: `Phone ${r.phone} is not a 10-digit number` });
    if ((phone && phones.has(phone)) || (email && emails.has(email))) return skipped.push({ row, reason: 'Duplicate (phone or e-mail already known)' });
    if (phone) phones.add(phone);
    if (email) emails.add(email);
    ok.push({ ...r, phone, email: email || undefined, name: (r.name ?? '').trim() || (r.company ?? '').trim() || 'Unknown', row });
  });
  return { ok, skipped };
}
