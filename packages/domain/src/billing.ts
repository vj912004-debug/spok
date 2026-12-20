import { addDays, addMonths } from './dates';
import { fyRange } from './fy';
import { validateGstin } from './gstin';
import { dec, money, money2, type Numeric } from './money';
import { formatINR } from './format';

/* ──────────────────────────────────────────────────────────────────────────
 * Phase 4 rules: production / QC / dispatch / sales billing.
 * Pure functions, used by the API hooks and unit-tested.
 * ────────────────────────────────────────────────────────────────────────── */

// ── Job card stages ─────────────────────────────────────────────────────────
export const JC_STAGES = ['PLANNED', 'FABRICATION', 'ASSEMBLY', 'WIRING', 'TESTING', 'PAINTING', 'COMPLETED'] as const;
export type JcStage = (typeof JC_STAGES)[number];

/** Stages move forward one step at a time, or back (rework). COMPLETED is final. */
export function canMoveJobCard(from: string | null | undefined, to: string): { ok: boolean; reason?: string } {
  const a = JC_STAGES.indexOf((from || 'PLANNED') as JcStage);
  const b = JC_STAGES.indexOf(to as JcStage);
  if (b < 0) return { ok: false, reason: `Unknown stage ${to}.` };
  if (a === JC_STAGES.length - 1) return { ok: false, reason: 'This job card is already completed.' };
  if (b === a) return { ok: false, reason: `The job card is already at ${to}.` };
  if (b > a + 1) return { ok: false, reason: `Finish ${JC_STAGES[a + 1]} before moving to ${to}.` };
  return { ok: true };
}

// ── FAT (factory acceptance test) ──────────────────────────────────────────
export type FatReadings = { vacuumMbar: Numeric; flowLph: Numeric; outletBdvKv: Numeric; outletPpm: Numeric; heaterOk?: boolean | null };
export type FatLimits = { bdvMinKv: Numeric; ppmMax: Numeric; vacuumMaxMbar: Numeric; flowMinPct: Numeric; ratedLph?: Numeric };
export type FatCheck = { key: string; label: string; value: string; limit: string; ok: boolean };

/** Pass only when every reading is inside its limit. Flow is checked against the rated capacity when known. */
export function fatResult(r: FatReadings, l: FatLimits): { pass: boolean; checks: FatCheck[]; summary: string } {
  const checks: FatCheck[] = [];
  const need = (v: Numeric, name: string) => {
    if (v == null || v === '') throw new Error(`Enter the ${name} reading.`);
    return dec(v);
  };
  const bdv = need(r.outletBdvKv, 'outlet BDV');
  const ppm = need(r.outletPpm, 'outlet moisture');
  const vac = need(r.vacuumMbar, 'vacuum');
  const flow = need(r.flowLph, 'flow rate');
  checks.push({ key: 'outletBdvKv', label: 'Outlet BDV', value: `${bdv} kV`, limit: `≥ ${dec(l.bdvMinKv)} kV`, ok: bdv.gte(dec(l.bdvMinKv)) });
  checks.push({ key: 'outletPpm', label: 'Outlet moisture', value: `${ppm} PPM`, limit: `≤ ${dec(l.ppmMax)} PPM`, ok: ppm.lte(dec(l.ppmMax)) });
  checks.push({ key: 'vacuumMbar', label: 'Vacuum', value: `${vac} mbar`, limit: `≤ ${dec(l.vacuumMaxMbar)} mbar`, ok: vac.lte(dec(l.vacuumMaxMbar)) });
  if (l.ratedLph != null && dec(l.ratedLph).gt(0)) {
    const min = dec(l.ratedLph).mul(dec(l.flowMinPct)).div(100).toDecimalPlaces(0);
    checks.push({ key: 'flowLph', label: 'Flow rate', value: `${flow} LPH`, limit: `≥ ${min} LPH (${dec(l.flowMinPct)}% of rated ${dec(l.ratedLph)})`, ok: flow.gte(min) });
  } else {
    checks.push({ key: 'flowLph', label: 'Flow rate', value: `${flow} LPH`, limit: '> 0', ok: flow.gt(0) });
  }
  checks.push({ key: 'heaterOk', label: 'Heaters & controls', value: r.heaterOk ? 'OK' : 'Not OK', limit: 'OK', ok: !!r.heaterOk });
  const failed = checks.filter((c) => !c.ok);
  return { pass: !failed.length, checks, summary: failed.length ? `FAIL: ${failed.map((c) => `${c.label} ${c.value} (needs ${c.limit})`).join('; ')}` : 'PASS: all readings inside limits.' };
}

// ── Warranty ────────────────────────────────────────────────────────────────
/** Warranty runs from the commissioning date for N months; the last covered day is the day before. */
export function warrantyEnd(commissionedOn: string, months: number): string {
  if (!Number.isInteger(months) || months < 0) throw new Error('Warranty months must be a whole number.');
  if (months === 0) return addDays(commissionedOn, -1);
  return addDays(addMonths(commissionedOn, months), -1);
}
export function inWarranty(end: string | null | undefined, onDate: string): boolean {
  return !!end && onDate <= end;
}

// ── Dispatch serial check ───────────────────────────────────────────────────
export type DispatchLine = { lineNo: number; isMachine: boolean; machineId?: string | null; qty: Numeric; description?: string };
/** A machine line needs a serial and quantity 1; a serial cannot appear twice. */
export function dispatchSerialIssues(lines: DispatchLine[]): string[] {
  const out: string[] = [];
  const seen = new Map<string, number>();
  for (const l of lines) {
    if (!l.isMachine) continue;
    if (!l.machineId) { out.push(`Line ${l.lineNo}: choose the machine serial for ${l.description ?? 'the machine'}.`); continue; }
    if (!dec(l.qty).eq(1)) out.push(`Line ${l.lineNo}: a machine serial line must have quantity 1.`);
    const prev = seen.get(l.machineId);
    if (prev) out.push(`Line ${l.lineNo}: the same serial is already on line ${prev}.`);
    else seen.set(l.machineId, l.lineNo);
  }
  return out;
}

// ── Credit / debit notes ────────────────────────────────────────────────────
/**
 * Section 34: a credit note for an invoice must be issued by 30 November after the end of the
 * financial year of the invoice (or the annual return date, if earlier — not modelled).
 */
export function creditNoteDeadline(invoiceDate: string): string {
  const fy = fyRange(new Date(`${invoiceDate}T06:00:00Z`));
  return `${fy.end.slice(0, 4)}-11-30`;
}

/** A credit note cannot exceed what is left of the invoice after earlier credit notes. */
export function creditNoteCheck(p: { invoiceTotal: Numeric; earlierCredits: Numeric; noteTotal: Numeric; invoiceDate: string; noteDate: string }): string | null {
  const left = money(p.invoiceTotal).sub(money(p.earlierCredits));
  if (money(p.noteTotal).lte(0)) return 'The credit note total must be more than zero.';
  if (money(p.noteTotal).gt(left)) return `Credit note ${formatINR(money2(p.noteTotal))} is more than the ${formatINR(left.toFixed(2))} left on the invoice after earlier credit notes.`;
  const last = creditNoteDeadline(p.invoiceDate);
  if (p.noteDate > last) return `GST allows a credit note for this invoice only until ${last.split('-').reverse().join('-')} (30 Nov after its financial year).`;
  if (p.noteDate < p.invoiceDate) return 'A credit note cannot be dated before its invoice.';
  return null;
}

/** How a note changes what the customer owes on an invoice. CN reduces, DN increases. */
export function noteEffect(kind: 'CN' | 'DN', invoiceBalance: Numeric, noteTotal: Numeric): { applied: string; invoiceBalance: string; leftOnNote: string } {
  const bal = money(invoiceBalance);
  const amt = money(noteTotal);
  if (kind === 'DN') return { applied: amt.toFixed(2), invoiceBalance: bal.add(amt).toFixed(2), leftOnNote: '0.00' };
  const applied = bal.lte(0) ? dec(0) : bal.lt(amt) ? bal : amt;
  return { applied: money2(applied), invoiceBalance: money2(bal.sub(applied)), leftOnNote: money2(amt.sub(applied)) };
}

// ── E-invoice (IRP) and e-way bill ─────────────────────────────────────────
/** E-invoice applies to B2B invoices (buyer has a GSTIN) of a company above the turnover limit. */
export function irnRequired(p: { einvoiceApplicable: boolean; buyerGstin?: string | null; docType: string }): boolean {
  return p.einvoiceApplicable && !!p.buyerGstin && ['TI', 'CN', 'DN'].includes(p.docType);
}
/** A final (non-provisional) print of an invoice needs its IRN when e-invoice applies. */
export function finalPrintAllowed(p: { einvoiceApplicable: boolean; buyerGstin?: string | null; docType: string; irn?: string | null }): boolean {
  return !irnRequired(p) || !!p.irn;
}
/** IRN can be cancelled on the IRP only within 24 hours of the acknowledgement. */
export function canCancelIrn(ackDate: Date | string, now = new Date()): boolean {
  const t = typeof ackDate === 'string' ? new Date(ackDate) : ackDate;
  return now.getTime() - t.getTime() <= 24 * 3600 * 1000;
}
/** E-way bill is needed for goods worth more than the limit (₹50,000). Services (SAC 99…) never need one. */
export function ewbRequired(lines: { hsn?: string | null; taxable: Numeric; tax?: Numeric }[], threshold: Numeric = 50000): boolean {
  const goods = lines.filter((l) => !(l.hsn ?? '').startsWith('99'));
  if (!goods.length) return false;
  const value = goods.reduce((s, l) => s.add(dec(l.taxable)).add(dec(l.tax ?? 0)), dec(0));
  return value.gt(dec(threshold));
}
/** Validity: 1 day per 200 km (part counts as a day) for normal cargo; ends at midnight of the last day. */
export function ewbValidUpto(generatedOn: string, distanceKm: number): string {
  if (!(distanceKm > 0)) throw new Error('Enter the approximate distance in km.');
  const days = Math.ceil(distanceKm / 200);
  return addDays(generatedOn, days);
}

export type IrnParty = { gstin: string; legalName: string; address1: string; city: string; pincode: string; stateCode: string; phone?: string | null; email?: string | null };
export type IrnLine = { slNo: number; description: string; hsn: string; isService: boolean; qty: Numeric; uom: string; rate: Numeric; discount: Numeric; taxable: Numeric; gstRate: Numeric; igst: Numeric; cgst: Numeric; sgst: Numeric; total: Numeric };
export type IrnDoc = { docType: 'INV' | 'CRN' | 'DBN'; docNo: string; docDate: string; seller: IrnParty; buyer: IrnParty; posStateCode: string; lines: IrnLine[]; reverseCharge?: boolean; roundOff?: Numeric; total: Numeric };

const nic = (d: string) => d.split('-').reverse().join('/');
/** Build the IRP request (NIC e-invoice schema 1.1) and list everything that would make the IRP reject it. */
export function buildIrnPayload(d: IrnDoc): { payload: Record<string, unknown>; errors: string[] } {
  const errors: string[] = [];
  for (const [who, p] of [['Seller', d.seller], ['Buyer', d.buyer]] as const) {
    const g = validateGstin(p.gstin ?? '');
    if (!g.valid) errors.push(`${who} GSTIN: ${g.error}`);
    if (!/^[1-9][0-9]{5}$/.test(p.pincode ?? '')) errors.push(`${who} pincode must be 6 digits.`);
    if (!p.address1 || p.address1.length < 3) errors.push(`${who} address is missing.`);
    if (!p.city) errors.push(`${who} city is missing.`);
  }
  if (!/^[A-Za-z0-9/-]{1,16}$/.test(d.docNo)) errors.push('Document number must be up to 16 letters, digits, / or -.');
  if (!d.lines.length) errors.push('The invoice has no lines.');
  d.lines.forEach((l) => { if (!/^[0-9]{4,8}$/.test(l.hsn ?? '')) errors.push(`Line ${l.slNo}: HSN/SAC must be 4–8 digits.`); });
  const sum = (k: keyof IrnLine) => d.lines.reduce((s, l) => s.add(money(l[k] as Numeric)), dec(0));
  const totals = { taxable: sum('taxable'), igst: sum('igst'), cgst: sum('cgst'), sgst: sum('sgst') };
  const computed = totals.taxable.add(totals.igst).add(totals.cgst).add(totals.sgst).add(money(d.roundOff ?? 0));
  if (computed.sub(money(d.total)).abs().gt(1)) errors.push(`Line totals ${money2(computed)} do not add up to the invoice total ${money2(d.total)}.`);
  const party = (p: IrnParty, pos?: string) => ({
    Gstin: p.gstin, LglNm: p.legalName, Addr1: p.address1, Loc: p.city, Pin: Number(p.pincode), Stcd: p.stateCode,
    ...(pos ? { Pos: pos } : {}), ...(p.phone ? { Ph: p.phone.replace(/\D/g, '').slice(-12) } : {}), ...(p.email ? { Em: p.email } : {}),
  });
  const payload = {
    Version: '1.1',
    TranDtls: { TaxSch: 'GST', SupTyp: 'B2B', RegRev: d.reverseCharge ? 'Y' : 'N', IgstOnIntra: 'N' },
    DocDtls: { Typ: d.docType, No: d.docNo, Dt: nic(d.docDate) },
    SellerDtls: party(d.seller),
    BuyerDtls: party(d.buyer, d.posStateCode),
    ItemList: d.lines.map((l) => ({
      SlNo: String(l.slNo), PrdDesc: l.description.slice(0, 300), IsServc: l.isService ? 'Y' : 'N', HsnCd: l.hsn,
      Qty: Number(dec(l.qty).toFixed(3)), Unit: (l.uom || 'NOS').toUpperCase().slice(0, 8), UnitPrice: Number(money2(l.rate)),
      TotAmt: Number(money(dec(l.rate).mul(dec(l.qty))).toFixed(2)), Discount: Number(money2(l.discount)), AssAmt: Number(money2(l.taxable)),
      GstRt: Number(dec(l.gstRate).toFixed(2)), IgstAmt: Number(money2(l.igst)), CgstAmt: Number(money2(l.cgst)), SgstAmt: Number(money2(l.sgst)), TotItemVal: Number(money2(l.total)),
    })),
    ValDtls: {
      AssVal: Number(money2(totals.taxable)), IgstVal: Number(money2(totals.igst)), CgstVal: Number(money2(totals.cgst)), SgstVal: Number(money2(totals.sgst)),
      RndOffAmt: Number(money2(d.roundOff ?? 0)), TotInvVal: Number(money2(d.total)),
    },
  };
  return { payload, errors };
}
