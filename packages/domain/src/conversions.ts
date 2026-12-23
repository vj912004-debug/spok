import Decimal from 'decimal.js';

/**
 * "Convert to…" map: which document can be made from which, following the
 * brief's workflows (manufacturing, purchase, rental, service).
 * Every unit of a source line flows down one path, so a quantity can never
 * be converted twice.
 */
export type Conversion = { to: string; label: string };

const C = (to: string, label: string): Conversion => ({ to, label });

export const CONVERSIONS: Record<string, Conversion[]> = {
  LEAD: [C('ENQ', 'Create enquiry')],
  ENQ: [C('QTN', 'Create quotation'), C('RQ', 'Create rental quotation'), C('ST', 'Create service ticket')],
  QTN: [C('CPO', 'Record customer PO'), C('SO', 'Convert to sales order'), C('PI', 'Convert to proforma')],
  CPO: [C('SO', 'Convert to sales order')],
  SO: [C('PI', 'Create proforma invoice'), C('OBOM', 'Create order BOM'), C('JC', 'Create job card'), C('PL', 'Create packing list'), C('TI', 'Create tax invoice')],
  PI: [C('RCPT', 'Record advance receipt'), C('SO', 'Convert to sales order')],
  OBOM: [C('IND', 'Raise indent for shortages')],
  IND: [C('RFQ', 'Send RFQ'), C('PO', 'Create purchase order')],
  RFQ: [C('PO', 'Create purchase order')],
  PO: [C('GE', 'Record gate entry'), C('GRN', 'Receive goods (GRN)'), C('JWC', 'Send job-work challan')],
  JWC: [C('JWC', 'Receive back from job worker')],
  GE: [C('GRN', 'Receive goods (GRN)')],
  GRN: [C('IQC', 'Incoming QC'), C('PB', 'Pass purchase bill')],
  STC: [C('STA', 'Create stock adjustment')],
  IQC: [C('NCR', 'Raise non-conformance')],
  PB: [C('PDN', 'Raise debit note'), C('PAY', 'Pay vendor')],
  JC: [C('MIS', 'Issue material'), C('RWK', 'Rework note'), C('FAT', 'FAT report')],
  FAT: [C('TC', 'Generate test certificate'), C('RWK', 'Rework note (failed FAT)')],
  TC: [C('PL', 'Create packing list')],
  PL: [C('DC', 'Create delivery challan')],
  DC: [C('TI', 'Create tax invoice'), C('POD', 'Record proof of delivery')],
  TI: [C('ICR', 'Installation report'), C('RCPT', 'Record receipt'), C('CN', 'Raise credit note'), C('DN', 'Raise debit note')],
  RQ: [C('RA', 'Create rental agreement')],
  RA: [C('SD', 'Record security deposit'), C('RDC', 'Dispatch machine (returnable DC)'), C('PDI', 'Pre-dispatch inspection')],
  RDC: [C('TI', 'Create rent invoice'), C('RRC', 'Return challan'), C('RUS', 'Record usage')],
  RRC: [C('RIN', 'Return inspection')],
  RIN: [C('TI', 'Create damage invoice')],
  ST: [C('SQ', 'Create service quotation'), C('SVR', 'Visit report')],
  SQ: [C('SVR', 'Visit report')],
  SVR: [C('OTR', 'Oil test report'), C('MIS', 'Issue spares'), C('TI', 'Create service invoice')],
  AMC: [C('TI', 'Create AMC invoice'), C('ST', 'Schedule AMC visit')],
};

export const conversionsFor = (from: string): Conversion[] => CONVERSIONS[from] ?? [];

/**
 * Lanes. By default all targets of a source share ONE balance (the MAIN lane), so a
 * quantity flows down one path only (SO → packing list → challan → invoice, or SO →
 * invoice, never both). Side lanes have their own balance: a proforma, an order BOM or
 * a job card can each cover the whole order without using up what is left to deliver.
 */
export const SIDE_LANES: Record<string, string[]> = {
  QTN: ['PI'],
  SO: ['PI', 'OBOM', 'JC'],
  PO: ['GE'],
  GRN: ['IQC'],
  JC: ['MIS', 'RWK'],
  TI: ['ICR', 'CN', 'DN'],
  RDC: ['TI', 'RUS'],
  RA: ['PDI'],
  DC: ['POD'],
  IQC: ['NCR'],
  SVR: ['OTR', 'MIS'],
  AMC: ['TI', 'ST'],
};
export const MAIN_LANE = 'MAIN';
/**
 * Targets that work on amounts, not quantities: a credit or debit note copies the invoice lines
 * for reference but never uses up their quantity (several price-difference notes are normal).
 */
export const UNMETERED: Record<string, string[]> = { TI: ['CN', 'DN'], RDC: ['TI', 'RUS'], RA: ['PDI'], DC: ['POD'], IQC: ['NCR'], AMC: ['TI', 'ST'] };
export const isMetered = (from: string, to: string) => !UNMETERED[from]?.includes(to);
export const laneOf = (from: string, to: string): string => (SIDE_LANES[from]?.includes(to) ? to : MAIN_LANE);
/** Lanes a source has: MAIN (if any target is in it) plus each side lane. */
export const lanesFor = (from: string): string[] => [...new Set(conversionsFor(from).map((c) => laneOf(from, c.to)))];
export const canConvert = (from: string, to: string) => conversionsFor(from).some((c) => c.to === to);

/** A source document can be converted only once it is approved (and not closed or cancelled). */
export const CONVERTIBLE_STATUSES = ['APPROVED'];

export type LineBalance = { lineId: string; qty: string; converted: string; remaining: string };

/** Remaining per source line = qty − Σ qty of child lines in non-cancelled documents. */
export function lineBalances(
  sourceLines: { id: string; qty: Decimal.Value }[],
  childLines: { sourceLineId: string | null; qty: Decimal.Value; docStatus: string; docType?: string }[],
  lane?: { from: string; lane: string },
): LineBalance[] {
  const inLane = (c: { docType?: string }) => !lane || !c.docType || (laneOf(lane.from, c.docType) === lane.lane && isMetered(lane.from, c.docType));
  return sourceLines.map((l) => {
    const converted = childLines
      .filter((c) => c.sourceLineId === l.id && c.docStatus !== 'CANCELLED' && inLane(c))
      .reduce((s, c) => s.add(c.qty), new Decimal(0));
    const qty = new Decimal(l.qty);
    return {
      lineId: l.id,
      qty: qty.toFixed(3),
      converted: converted.toFixed(3),
      remaining: Decimal.max(0, qty.sub(converted)).toFixed(3),
    };
  });
}

/** Plain-language error, or null when the requested quantities fit. */
export function validateConversion(balances: LineBalance[], requested: { lineId: string; qty: Decimal.Value }[]): string | null {
  if (requested.length === 0) return 'Select at least one line with a quantity to convert.';
  for (const r of requested) {
    const b = balances.find((x) => x.lineId === r.lineId);
    if (!b) return 'A selected line does not belong to this document.';
    const q = new Decimal(r.qty);
    if (q.lte(0)) return 'Quantity to convert must be more than zero.';
    if (q.gt(b.remaining)) {
      return `Only ${new Decimal(b.remaining).toString()} is left on a line but ${q.toString()} was asked for. A quantity cannot be converted twice.`;
    }
  }
  return null;
}

export function conversionState(balances: LineBalance[]): 'NONE' | 'PARTIAL' | 'FULL' {
  const left = balances.filter((b) => new Decimal(b.remaining).gt(0)).length;
  if (left === 0) return 'FULL';
  return balances.every((b) => new Decimal(b.converted).isZero()) ? 'NONE' : 'PARTIAL';
}
