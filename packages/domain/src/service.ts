import { addDays, addMonths, daysInclusive, diffDays } from './dates';
import { dec, money, money2, type Numeric } from './money';
import { formatDate } from './format';

/* ──────────────────────────────────────────────────────────────────────────
 * Phase 6 service rules: warranty / AMC coverage, approval of chargeable work
 * under cover, oil test verdicts, AMC visit and billing plans, renewals.
 * ────────────────────────────────────────────────────────────────────────── */

export type Coverage = { kind: 'WARRANTY' | 'AMC' | 'NONE'; until: string | null; ref: string | null; label: string };
export type AmcCover = { docNo: string; from: string; to: string };

/** What covers a machine on a date: warranty first, then a live AMC. */
export function coverageOn(p: { warrantyEnd?: string | null; amcs?: AmcCover[]; date: string }): Coverage {
  if (p.warrantyEnd && p.date <= p.warrantyEnd) return { kind: 'WARRANTY', until: p.warrantyEnd, ref: null, label: `Under warranty until ${formatDate(p.warrantyEnd)}` };
  const amc = (p.amcs ?? []).filter((a) => a.from <= p.date && p.date <= a.to).sort((a, b) => b.to.localeCompare(a.to))[0];
  if (amc) return { kind: 'AMC', until: amc.to, ref: amc.docNo, label: `Under AMC ${amc.docNo} until ${formatDate(amc.to)}` };
  return { kind: 'NONE', until: null, ref: null, label: p.warrantyEnd ? `Warranty ended ${formatDate(p.warrantyEnd)}; no AMC` : 'No warranty or AMC' };
}

/** A chargeable invoice for a machine under warranty or AMC needs approval (it should normally be free). */
export function coverApprovalReason(cover: Coverage, invoiceTotal: Numeric): string | null {
  if (cover.kind === 'NONE' || money(invoiceTotal).lte(0)) return null;
  return `Chargeable service invoice (₹${money2(invoiceTotal)}) for a machine ${cover.label.charAt(0).toLowerCase()}${cover.label.slice(1)}.`;
}

// ── oil test ────────────────────────────────────────────────────────────────
export type OilLimits = { bdvMinKv: Numeric; ppmMax: Numeric; acidityMax?: Numeric | null; iftMin?: Numeric | null; tanDeltaMax?: Numeric | null };
export type OilReading = { bdv?: Numeric; ppm?: Numeric; acidity?: Numeric; ift?: Numeric; tanDelta?: Numeric };
export type OilCheck = { key: string; label: string; before: string | null; after: string | null; limit: string; ok: boolean | null; change: string | null };

const has = (v: Numeric) => v !== null && v !== undefined && v !== '';
/** Verdict on the oil after treatment. Readings not taken are shown but not judged. Acceptance limits come from settings. */
export function oilVerdict(before: OilReading, after: OilReading, l: OilLimits): { pass: boolean | null; checks: OilCheck[]; summary: string } {
  const checks: OilCheck[] = [];
  const add = (key: keyof OilReading, label: string, unit: string, limit: Numeric | null | undefined, dir: 'min' | 'max') => {
    const b = has(before[key]) ? dec(before[key]) : null;
    const a = has(after[key]) ? dec(after[key]) : null;
    const hasLimit = has(limit ?? null);
    const ok = a == null || !hasLimit ? null : dir === 'min' ? a.gte(dec(limit!)) : a.lte(dec(limit!));
    const change = a != null && b != null && !b.isZero() ? `${a.sub(b).div(b).mul(100).toFixed(0)}%` : null;
    checks.push({ key, label, before: b ? `${b} ${unit}`.trim() : null, after: a ? `${a} ${unit}`.trim() : null, limit: hasLimit ? `${dir === 'min' ? '≥' : '≤'} ${dec(limit!)} ${unit}`.trim() : '—', ok, change });
  };
  add('bdv', 'Breakdown voltage', 'kV', l.bdvMinKv, 'min');
  add('ppm', 'Moisture', 'PPM', l.ppmMax, 'max');
  add('acidity', 'Acidity', 'mg KOH/g', l.acidityMax, 'max');
  add('ift', 'Interfacial tension', 'mN/m', l.iftMin, 'min');
  add('tanDelta', 'Tan delta', '', l.tanDeltaMax, 'max');
  const judged = checks.filter((c) => c.ok !== null);
  if (!judged.length) return { pass: null, checks, summary: 'No after-treatment readings to judge.' };
  const failed = judged.filter((c) => !c.ok);
  return { pass: !failed.length, checks, summary: failed.length ? `Not within limits: ${failed.map((c) => `${c.label} ${c.after} (needs ${c.limit})`).join('; ')}` : 'Oil within limits after treatment.' };
}

// ── AMC ────────────────────────────────────────────────────────────────────
/** Evenly spaced preventive visits over the contract: n per year, first one an interval after the start. */
export function amcVisitPlan(from: string, to: string, visitsPerYear: number): string[] {
  if (!Number.isInteger(visitsPerYear) || visitsPerYear < 1 || visitsPerYear > 52) throw new Error('Visits per year must be 1 to 52.');
  if (to < from) throw new Error('The AMC ends before it starts.');
  const days = daysInclusive(from, to);
  const count = Math.max(1, Math.round((days / 365) * visitsPerYear));
  const step = days / count;
  return Array.from({ length: count }, (_, i) => addDays(from, Math.min(days - 1, Math.round(step * (i + 1)) - Math.round(step / 2))));
}

export type Instalment = { no: number; from: string; to: string; amount: string };
/** Billing plan for an AMC: one upfront bill, or quarterly / half-yearly parts; the last part takes the rounding. */
export function amcBillingPlan(from: string, to: string, billing: 'UPFRONT' | 'QUARTERLY' | 'HALF_YEARLY' | null | undefined, total: Numeric): Instalment[] {
  const months = billing === 'QUARTERLY' ? 3 : billing === 'HALF_YEARLY' ? 6 : 0;
  if (!months) return [{ no: 1, from, to, amount: money2(total) }];
  const parts: { from: string; to: string }[] = [];
  for (let k = 0, s = from; s <= to && k < 40; k++) {
    const e = addDays(addMonths(from, months * (k + 1)), -1);
    parts.push({ from: s, to: e < to ? e : to });
    s = addDays(e, 1);
  }
  const each = money(dec(total).div(parts.length));
  return parts.map((p, i) => ({ no: i + 1, ...p, amount: i === parts.length - 1 ? money2(money(total).sub(each.mul(parts.length - 1))) : money2(each) }));
}

/** Days to expiry and whether the renewal notice is due. */
export function amcRenewal(endDate: string, today: string, noticeDays: number): { daysLeft: number; due: boolean; expired: boolean } {
  const daysLeft = diffDays(today, endDate);
  return { daysLeft, due: daysLeft >= 0 && daysLeft <= noticeDays, expired: daysLeft < 0 };
}
