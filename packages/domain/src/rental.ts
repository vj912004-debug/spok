import { addDays, addMonths, daysInclusive, monthEnd } from './dates';
import { dec, money, money2, type Numeric } from './money';
import { formatINR } from './format';

/* ──────────────────────────────────────────────────────────────────────────
 * Phase 5 rental rules: availability, rent periods, pro-rata charges,
 * minimum period, security deposit as a liability. Pure and unit-tested.
 * ────────────────────────────────────────────────────────────────────────── */

export type BillingCycle = 'MONTH_END' | 'ANNIVERSARY';
export type RentBasis = 'DAY' | 'WEEK' | 'MONTH';
export type RentPeriod = { from: string; to: string; days: number; cycleDays: number; final: boolean };

/** The billing cycle (full period) that contains `date`. */
export function cycleOf(start: string, cycle: BillingCycle, date: string): { from: string; to: string; days: number } {
  if (cycle === 'MONTH_END') {
    const from = `${date.slice(0, 7)}-01`;
    const to = monthEnd(date);
    return { from, to, days: daysInclusive(from, to) };
  }
  let k = (Number(date.slice(0, 4)) - Number(start.slice(0, 4))) * 12 + Number(date.slice(5, 7)) - Number(start.slice(5, 7));
  if (addMonths(start, k) > date) k -= 1;
  if (k < 0) k = 0;
  const from = addMonths(start, k);
  const to = addDays(addMonths(start, k + 1), -1);
  return { from, to, days: daysInclusive(from, to) };
}

/**
 * Rent periods that are due for billing as of `asOf`, in arrears: a period is billed once it has
 * ended, and the last one ends on the return date. Nothing is billed after the return.
 */
export function periodsDue(p: { start: string; cycle: BillingCycle; billedUpTo?: string | null; returnDate?: string | null; asOf: string }): RentPeriod[] {
  const out: RentPeriod[] = [];
  let cursor = p.billedUpTo ? addDays(p.billedUpTo, 1) : p.start;
  if (cursor < p.start) cursor = p.start;
  for (let guard = 0; guard < 240; guard++) {
    if (p.returnDate && cursor > p.returnDate) break;
    const c = cycleOf(p.start, p.cycle, cursor);
    let to = c.to;
    let final = false;
    if (p.returnDate && p.returnDate <= to) { to = p.returnDate; final = true; }
    if (to > p.asOf) break;
    out.push({ from: cursor, to, days: daysInclusive(cursor, to), cycleDays: c.days, final });
    if (final) break;
    cursor = addDays(to, 1);
  }
  return out;
}

/** Rent for one period. Monthly rent is pro-rated by days of the cycle; weekly by days / 7. */
export function rentCharge(basis: RentBasis, rate: Numeric, days: number, cycleDays: number): string {
  const r = dec(rate);
  if (basis === 'DAY') return money2(r.mul(days));
  if (basis === 'WEEK') return money2(r.mul(days).div(7));
  return days >= cycleDays ? money2(r) : money2(r.mul(days).div(cycleDays));
}

/** Rate per day used for a minimum-period top-up. Monthly rent: rate / 30. */
export function dayRate(basis: RentBasis, rate: Numeric): string {
  const r = dec(rate);
  return money2(basis === 'DAY' ? r : basis === 'WEEK' ? r.div(7) : r.div(30));
}

/** Days still to be charged so that the hire is not shorter than the minimum. */
export function minimumTopUpDays(totalDaysOnRent: number, minDays: number | null | undefined): number {
  return minDays && totalDaysOnRent < minDays ? minDays - totalDaysOnRent : 0;
}

// ── availability ────────────────────────────────────────────────────────────
export type RentalMachine = { serial: string; status: string; ownershipType?: string | null; warehouseKind?: string | null; bookedByOther?: string | null };

/** A machine can go out on rent only from the rental yard, when it is free (available, or reserved for this agreement). */
export function rentalDispatchIssue(m: RentalMachine): string | null {
  if (m.ownershipType && m.ownershipType !== 'RENTAL_FLEET') return `Machine ${m.serial} is not in the rental fleet.`;
  if (m.warehouseKind !== 'RENTAL_YARD') return `Machine ${m.serial} is not in the rental yard. Bring it to the yard (stock transfer / return) before dispatch.`;
  if (!['AVAILABLE', 'RESERVED', 'RETURNED'].includes(m.status)) return `Machine ${m.serial} is ${m.status.replace(/_/g, ' ').toLowerCase()} and cannot go out on rent.`;
  if (m.bookedByOther) return `Machine ${m.serial} is booked on agreement ${m.bookedByOther}.`;
  return null;
}

/** Two date ranges overlap (inclusive). An open end means "until returned". */
export function rangesOverlap(a: { from: string; to?: string | null }, b: { from: string; to?: string | null }): boolean {
  return a.from <= (b.to ?? '9999-12-31') && b.from <= (a.to ?? '9999-12-31');
}

// ── security deposit (a liability, never income) ───────────────────────────
export type DepositEntry = { kind: 'RECEIVED' | 'REFUNDED' | 'ADJUSTED'; amount: Numeric };
export function depositHeld(entries: DepositEntry[]): string {
  return money2(entries.reduce((s, e) => (e.kind === 'RECEIVED' ? s.add(money(e.amount)) : s.sub(money(e.amount))), dec(0)));
}
/** A refund or adjustment cannot exceed what is held. */
export function depositEntryIssue(held: Numeric, entry: DepositEntry): string | null {
  if (money(entry.amount).lte(0)) return 'Enter the deposit amount.';
  if (entry.kind !== 'RECEIVED' && money(entry.amount).gt(money(held))) return `Only ${formatINR(money2(held))} of deposit is held; ${formatINR(money2(entry.amount))} cannot be ${entry.kind === 'REFUNDED' ? 'refunded' : 'adjusted'}.`;
  return null;
}
