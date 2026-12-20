import Decimal from 'decimal.js';
import { DomainError } from './errors';

/**
 * Engineering, MRP, purchase, stores and bill-passing rules (Phase 3). Pure functions.
 * Quantities are 3-decimal strings, money 2-decimal strings.
 */
const D = (v: Decimal.Value | null | undefined) => new Decimal(v === null || v === undefined || v === '' ? 0 : v);
const q3 = (v: Decimal) => v.toDecimalPlaces(3, Decimal.ROUND_HALF_UP).toFixed(3);
const m2 = (v: Decimal) => v.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2);

// ── BOM explosion ───────────────────────────────────────────────────────────
export type BomComponentIn = { itemId: string | null; description: string; qty: Decimal.Value; uom?: string; wastagePct?: Decimal.Value; unitCost?: Decimal.Value };
export type BomNeed = { itemId: string | null; description: string; uom: string; qty: string; unitCost: string };

/** Components needed for `machines` units: qty × machines × (1 + wastage%), merged per item. */
export function explodeBom(components: BomComponentIn[], machines: Decimal.Value, bomWastagePct: Decimal.Value = 0): BomNeed[] {
  const n = D(machines);
  if (n.lte(0)) throw new DomainError('Quantity to build must be more than zero.');
  const out = new Map<string, BomNeed & { _q: Decimal }>();
  for (const c of components) {
    const w = D(c.wastagePct).gt(0) ? D(c.wastagePct) : D(bomWastagePct);
    const need = D(c.qty).mul(n).mul(new Decimal(1).add(w.div(100)));
    const key = c.itemId ?? `text:${c.description.trim().toLowerCase()}`;
    const prev = out.get(key);
    if (prev) prev._q = prev._q.add(need);
    else out.set(key, { itemId: c.itemId, description: c.description, uom: c.uom ?? 'NOS', qty: '0', unitCost: m2(D(c.unitCost)), _q: need });
  }
  return [...out.values()].map(({ _q, ...r }) => ({ ...r, qty: q3(_q) }));
}

// ── MRP ─────────────────────────────────────────────────────────────────────
export type Supply = { onHand: Decimal.Value; reserved?: Decimal.Value; onOrder?: Decimal.Value; indented?: Decimal.Value };
export type Shortage = { itemId: string; required: string; free: string; onOrder: string; indented: string; shortage: string };

/**
 * Net requirement per item: required − free stock − open PO qty − open indent qty.
 * Only items with a shortage are returned (rounded up to whole units for NOS-type items is the caller's choice).
 */
export function mrpShortages(required: Record<string, Decimal.Value>, supply: Record<string, Supply>): Shortage[] {
  const out: Shortage[] = [];
  for (const [itemId, req] of Object.entries(required)) {
    const s = supply[itemId] ?? { onHand: 0 };
    const free = Decimal.max(0, D(s.onHand).sub(D(s.reserved)));
    const short = D(req).sub(free).sub(D(s.onOrder)).sub(D(s.indented));
    if (short.gt(0)) out.push({ itemId, required: q3(D(req)), free: q3(free), onOrder: q3(D(s.onOrder)), indented: q3(D(s.indented)), shortage: q3(short) });
  }
  return out;
}

/** Items at or below reorder level: suggest reorder qty (or up to max stock, whichever is larger). */
export function reorderSuggestions(items: { itemId: string; onHand: Decimal.Value; onOrder?: Decimal.Value; reorderLevel: Decimal.Value; reorderQty?: Decimal.Value; maxStock?: Decimal.Value }[]) {
  return items
    .filter((i) => D(i.reorderLevel).gt(0) && D(i.onHand).add(D(i.onOrder)).lte(D(i.reorderLevel)))
    .map((i) => {
      const projected = D(i.onHand).add(D(i.onOrder));
      const toMax = D(i.maxStock).gt(0) ? D(i.maxStock).sub(projected) : new Decimal(0);
      const qty = Decimal.max(D(i.reorderQty), toMax, D(i.reorderLevel).sub(projected));
      return { itemId: i.itemId, projected: q3(projected), suggest: q3(qty) };
    })
    .filter((s) => D(s.suggest).gt(0));
}

// ── vendor choice ───────────────────────────────────────────────────────────
export type VendorQuote = { vendorId: string; rate: Decimal.Value; leadDays?: number | null; freight?: Decimal.Value | null; rating?: number | null };

/**
 * Ranks quotes for one item: lowest landed rate (rate + freight per unit) first; within 1% of the
 * best price, the shorter lead time and then the better rating win.
 */
export function rankQuotes(quotes: VendorQuote[]) {
  const withLanded = quotes.filter((x) => D(x.rate).gt(0)).map((x) => ({ ...x, landed: D(x.rate).add(D(x.freight)) }));
  if (!withLanded.length) return [];
  const best = Decimal.min(...withLanded.map((x) => x.landed));
  const band = best.mul(1.01);
  return withLanded
    .sort((a, b) => {
      const aIn = a.landed.lte(band), bIn = b.landed.lte(band);
      if (aIn !== bIn) return aIn ? -1 : 1;
      if (aIn && bIn) {
        const la = a.leadDays ?? 9999, lb = b.leadDays ?? 9999;
        if (la !== lb) return la - lb;
        const ra = a.rating ?? 0, rb = b.rating ?? 0;
        if (ra !== rb) return rb - ra;
      }
      return a.landed.cmp(b.landed);
    })
    .map((x, i) => ({ vendorId: x.vendorId, rate: m2(D(x.rate)), landed: m2(x.landed), leadDays: x.leadDays ?? null, rank: i + 1 }));
}

// ── GRN ─────────────────────────────────────────────────────────────────────
/** Accepted + rejected must equal received; blank accepted means all accepted. */
export function grnSplit(received: Decimal.Value, accepted?: Decimal.Value | null, rejected?: Decimal.Value | null): { accepted: string; rejected: string } {
  const r = D(received);
  const rej = D(rejected);
  const acc = accepted === null || accepted === undefined || accepted === '' ? r.sub(rej) : D(accepted);
  if (acc.lt(0) || rej.lt(0)) throw new DomainError('Accepted and rejected quantities cannot be negative.');
  if (!acc.add(rej).eq(r)) throw new DomainError(`Accepted (${acc.toString()}) + rejected (${rej.toString()}) must equal the quantity received (${r.toString()}).`);
  return { accepted: q3(acc), rejected: q3(rej) };
}

// ── 3-way match ─────────────────────────────────────────────────────────────
export type MatchTolerance = { qtyPct: Decimal.Value; ratePct: Decimal.Value; amount: Decimal.Value };
export type MatchLineIn = {
  lineId: string;
  description: string;
  billQty: Decimal.Value;
  billRate: Decimal.Value;
  poQty?: Decimal.Value | null;
  poRate?: Decimal.Value | null;
  /** accepted at GRN for this line (all bills so far, this one excluded) */
  grnAccepted?: Decimal.Value | null;
  billedBefore?: Decimal.Value | null;
};
export type MatchLine = { lineId: string; description: string; ok: boolean; issues: string[]; qtyOver: string; rateOverPct: string; amountOver: string };

/**
 * PO ↔ GRN ↔ bill. A line passes when the qty billed (with earlier bills) is within the accepted GRN
 * qty + qty tolerance, and the bill rate is within the PO rate + rate tolerance. The money effect of
 * all excesses together must also stay under the amount tolerance. Lines with no PO/GRN link are flagged.
 */
export function threeWayMatch(lines: MatchLineIn[], tol: MatchTolerance): { ok: boolean; lines: MatchLine[]; amountOver: string; summary: string } {
  const out: MatchLine[] = [];
  let totalOver = new Decimal(0);
  for (const l of lines) {
    const issues: string[] = [];
    const billQty = D(l.billQty), billRate = D(l.billRate);
    let qtyOver = new Decimal(0), rateOverPct = new Decimal(0), amtOver = new Decimal(0);
    if (l.grnAccepted === null || l.grnAccepted === undefined) issues.push('Not linked to a goods receipt');
    else {
      const allowed = D(l.grnAccepted).mul(new Decimal(1).add(D(tol.qtyPct).div(100)));
      const billedTotal = D(l.billedBefore).add(billQty);
      if (billedTotal.gt(allowed)) {
        qtyOver = billedTotal.sub(D(l.grnAccepted));
        issues.push(`Billed ${billedTotal.toString()} but only ${D(l.grnAccepted).toString()} accepted at GRN`);
        amtOver = amtOver.add(qtyOver.mul(billRate));
      }
    }
    if (l.poRate === null || l.poRate === undefined) issues.push('Not linked to a purchase order');
    else if (D(l.poRate).gt(0)) {
      const pct = billRate.sub(D(l.poRate)).div(D(l.poRate)).mul(100);
      if (pct.gt(D(tol.ratePct))) {
        rateOverPct = pct;
        issues.push(`Rate ₹${billRate.toString()} is ${pct.toDecimalPlaces(2).toString()}% above PO rate ₹${D(l.poRate).toString()}`);
        amtOver = amtOver.add(billRate.sub(D(l.poRate)).mul(billQty));
      }
    }
    totalOver = totalOver.add(amtOver);
    out.push({ lineId: l.lineId, description: l.description, ok: issues.length === 0, issues, qtyOver: q3(qtyOver), rateOverPct: m2(rateOverPct), amountOver: m2(amtOver) });
  }
  const unlinked = out.some((l) => l.issues.some((i) => i.startsWith('Not linked')));
  const withinAmount = totalOver.lte(D(tol.amount));
  // excesses that together stay within the amount tolerance are accepted
  const ok = !unlinked && (out.every((l) => l.ok) || withinAmount);
  const bad = out.filter((l) => !l.ok).length;
  const summary = ok
    ? bad ? `Matched within ₹${m2(D(tol.amount))} tolerance (₹${m2(totalOver)} over).` : 'PO, GRN and bill match.'
    : `${bad} line(s) do not match PO / GRN${totalOver.gt(0) ? `; ₹${m2(totalOver)} over` : ''}.`;
  return { ok, lines: out, amountOver: m2(totalOver), summary };
}

// ── job work / ITC-04 ───────────────────────────────────────────────────────
const dayNum = (iso: string) => Math.floor(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86400000);

/**
 * Material sent to a job worker must come back within 1 year (inputs) or 3 years (capital goods),
 * else it is treated as supplied on the date it was sent (CGST s.143).
 */
export function jobWorkStatus(sentOnIso: string, sentQty: Decimal.Value, returnedQty: Decimal.Value, todayIso: string, capitalGoods = false) {
  const pending = Decimal.max(0, D(sentQty).sub(D(returnedQty)));
  const limitDays = capitalGoods ? 3 * 365 : 365;
  const age = dayNum(todayIso) - dayNum(sentOnIso);
  const daysLeft = limitDays - age;
  return {
    pending: q3(pending),
    ageDays: age,
    daysLeft,
    state: pending.isZero() ? 'RETURNED' : daysLeft < 0 ? 'DEEMED_SUPPLY' : daysLeft <= 30 ? 'DUE_SOON' : 'OPEN',
  } as const;
}

/** ITC-04 quarter ("Q1".."Q4" of an FY like "2026-27") as ISO from/to. Half-yearly filers use H1/H2. */
export function itc04Period(fy: string, period: string): { from: string; to: string } {
  const y = Number(fy.slice(0, 4));
  if (!y) throw new DomainError('Financial year must look like 2026-27.');
  const map: Record<string, [string, string]> = {
    Q1: [`${y}-04-01`, `${y}-06-30`], Q2: [`${y}-07-01`, `${y}-09-30`], Q3: [`${y}-10-01`, `${y}-12-31`], Q4: [`${y + 1}-01-01`, `${y + 1}-03-31`],
    H1: [`${y}-04-01`, `${y}-09-30`], H2: [`${y}-10-01`, `${y + 1}-03-31`],
  };
  const p = map[period.toUpperCase()];
  if (!p) throw new DomainError('Period must be Q1–Q4 or H1/H2.');
  return { from: p[0], to: p[1] };
}

// ── payables ───────────────────────────────────────────────────────────────
/** Duplicate vendor bill: same vendor and the same bill no. (ignoring case, spaces, / and -). */
export const normaliseBillNo = (s: string | null | undefined) => (s ?? '').toUpperCase().replace(/[\s/\-_.]/g, '');
