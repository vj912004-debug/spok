import { DomainError } from './errors';
/**
 * Form definition per document type. The API validates `data` against it and
 * the web app renders the ST-ERP style header + item grid from it, so every
 * document behaves the same way (numbering, status, convert, print).
 *
 * Fields with `col` are stored in a Doc column; the rest go into Doc.data.
 */
export type FieldKind =
  | 'text' | 'textarea' | 'number' | 'money' | 'date' | 'select' | 'checkbox'
  | 'machine' | 'warehouse' | 'site' | 'user' | 'item';

export type DocColumn =
  | 'refNo' | 'refDate' | 'dueDate' | 'validUntil' | 'subject' | 'terms' | 'notes'
  | 'machineId' | 'warehouseId' | 'toWarehouseId' | 'siteId' | 'kind' | 'reverseCharge';

export type FieldDef = {
  key: string;
  label: string;
  kind: FieldKind;
  col?: DocColumn;
  required?: boolean;
  options?: { value: string; label: string }[];
  /** grid width hint 1–4 (of 4 columns) */
  span?: number;
  help?: string;
};

export type LineFieldDef = { key: string; label: string; kind: 'text' | 'number' | 'money' | 'machine' | 'date' | 'select'; options?: { value: string; label: string }[]; readOnly?: boolean };

export type DocFormDef = {
  party: 'customer' | 'vendor' | 'none';
  /** item grid */
  lines: boolean;
  /** GST on lines and totals */
  tax: boolean;
  /** quantities move stock when approved: +1 in, −1 out, 0 none */
  stock?: 1 | -1 | 0;
  linesLabel?: string;
  /** extra per-line fields stored in DocLine.data */
  lineFields?: LineFieldDef[];
  fields: FieldDef[];
  /** default terms template code */
  termsCode?: string;
};

const o = (...vals: [string, string][]) => vals.map(([value, label]) => ({ value, label }));

const NOTES: FieldDef = { key: 'notes', label: 'Remarks', kind: 'textarea', col: 'notes', span: 4 };
const TERMS: FieldDef = { key: 'terms', label: 'Terms & conditions', kind: 'textarea', col: 'terms', span: 4 };
const SUBJECT: FieldDef = { key: 'subject', label: 'Subject', kind: 'text', col: 'subject', span: 4 };
const REF = (label: string): FieldDef => ({ key: 'refNo', label, kind: 'text', col: 'refNo' });
const REF_DATE = (label: string): FieldDef => ({ key: 'refDate', label, kind: 'date', col: 'refDate' });
const MACHINE = (required = false, label = 'Machine serial'): FieldDef => ({ key: 'machineId', label, kind: 'machine', col: 'machineId', required });
const WH = (label = 'Store / location', required = true): FieldDef => ({ key: 'warehouseId', label, kind: 'warehouse', col: 'warehouseId', required });
const SITE: FieldDef = { key: 'siteId', label: 'Site', kind: 'site', col: 'siteId' };

export const LEAD_SOURCES = o(
  ['INDIAMART', 'IndiaMART'], ['TRADEINDIA', 'TradeIndia'], ['DIAL4TRADE', 'Dial4Trade'], ['WEBSITE', 'Website'],
  ['CALL', 'Phone call'], ['WHATSAPP', 'WhatsApp'], ['EMAIL', 'E-mail'], ['REFERENCE', 'Reference'], ['WALKIN', 'Walk-in'], ['OTHER', 'Other'],
);
export const ENQUIRY_TYPES = o(['NEW', 'New machine'], ['USED', 'Used machine'], ['RENTAL', 'Rental'], ['SERVICE', 'Service'], ['SPARES', 'Spares']);
export const INVOICE_KINDS = o(
  ['MACHINE', 'Machine'], ['USED_MACHINE', 'Used machine'], ['SPARES', 'Spares'], ['RENT', 'Monthly rent'],
  ['DAMAGE', 'Damage'], ['SERVICE', 'Service'], ['AMC', 'AMC'],
);
export const RENT_BASIS = o(['DAY', 'Per day'], ['WEEK', 'Per week'], ['MONTH', 'Per month']);
export const FILTRATION_BASIS = o(['LITRE', 'Per litre'], ['DAY', 'Per day'], ['LUMPSUM', 'Lump sum']);
export const LOST_REASONS = o(['PRICE', 'Price'], ['DELIVERY', 'Delivery time'], ['SPEC', 'Specification'], ['COMPETITOR', 'Went to competitor'], ['NO_DECISION', 'No decision / dropped'], ['OTHER', 'Other']);
export const PRODUCTION_STAGES = ['FABRICATION', 'ASSEMBLY', 'WIRING', 'TESTING', 'PAINTING'] as const;

export const DOC_FORMS: Record<string, DocFormDef> = {
  // ── Sales & CRM ──
  LEAD: {
    party: 'customer', lines: false, tax: false,
    fields: [
      { key: 'source', label: 'Source', kind: 'select', options: LEAD_SOURCES, required: true },
      { key: 'contactName', label: 'Contact person', kind: 'text', required: true },
      { key: 'phone', label: 'Phone', kind: 'text', required: true },
      { key: 'email', label: 'E-mail', kind: 'text' },
      { key: 'companyName', label: 'Company (if not a customer yet)', kind: 'text', span: 2 },
      { key: 'city', label: 'City', kind: 'text' },
      { key: 'gstin', label: 'GSTIN', kind: 'text' },
      { key: 'requirement', label: 'Requirement', kind: 'textarea', span: 4 },
      { key: 'expectedValue', label: 'Expected value', kind: 'money' },
      { key: 'assignedToId', label: 'Assigned to', kind: 'user' },
      { key: 'nextFollowUp', label: 'Next follow-up', kind: 'date' },
      { key: 'sourceRef', label: 'Portal enquiry ID', kind: 'text', help: 'IndiaMART / TradeIndia query ID, used to skip repeats on import' },
      NOTES,
    ],
  },
  ENQ: {
    party: 'customer', lines: false, tax: false,
    fields: [
      { key: 'kind', label: 'Enquiry type', kind: 'select', col: 'kind', options: ENQUIRY_TYPES, required: true },
      { key: 'requirement', label: 'Requirement', kind: 'textarea', span: 4, required: true },
      { key: 'capacityLph', label: 'Capacity (LPH)', kind: 'number' },
      { key: 'productLine', label: 'Product', kind: 'text', help: 'e.g. Transformer oil filtration plant' },
      SITE,
      { key: 'expectedValue', label: 'Expected value', kind: 'money' },
      { key: 'expectedClose', label: 'Expected order date', kind: 'date' },
      { key: 'nextFollowUp', label: 'Next follow-up', kind: 'date' },
      { key: 'assignedToId', label: 'Assigned to', kind: 'user' },
      NOTES,
    ],
  },
  TND: {
    party: 'customer', lines: false, tax: false,
    fields: [
      REF('Tender reference'),
      { key: 'subject', label: 'Tender title', kind: 'text', col: 'subject', span: 2, required: true },
      { key: 'dueDate', label: 'Submission deadline', kind: 'date', col: 'dueDate', required: true },
      { key: 'scope', label: 'Scope', kind: 'textarea', span: 4, required: true },
      { key: 'technicalRequirements', label: 'Technical requirements', kind: 'textarea', span: 4 },
      { key: 'commercialRequirements', label: 'Commercial requirements', kind: 'textarea', span: 4 },
      { key: 'emd', label: 'Security deposit / EMD', kind: 'money' },
      { key: 'assignedToId', label: 'Assigned owner', kind: 'user' },
      { key: 'submissionStatus', label: 'Submission status', kind: 'select', options: o(['PREPARING', 'Preparing'], ['SUBMITTED', 'Submitted'], ['WON', 'Won'], ['LOST', 'Lost'], ['CANCELLED', 'Withdrawn']) },
      NOTES,
    ],
  },
  QTN: {
    party: 'customer', lines: true, tax: true, termsCode: 'QTN-STD',
    fields: [
      { key: 'kind', label: 'Format', kind: 'select', col: 'kind', options: o(['NEW', 'New machine'], ['USED', 'Used machine'], ['SPARES', 'Spares'], ['SERVICE', 'Service']), required: true },
      SUBJECT,
      { key: 'validUntil', label: 'Valid until', kind: 'date', col: 'validUntil' },
      SITE,
      { key: 'deliveryWeeks', label: 'Delivery (weeks)', kind: 'number' },
      { key: 'paymentTerms', label: 'Payment terms', kind: 'text', span: 2 },
      { key: 'warranty', label: 'Warranty', kind: 'text' },
      { key: 'techSpec', label: 'Technical specification', kind: 'textarea', span: 4 },
      TERMS, NOTES,
    ],
  },
  CPO: {
    party: 'customer', lines: true, tax: true,
    fields: [REF('Customer PO no.'), REF_DATE('PO date'), SITE, { key: 'deliveryDate', label: 'Delivery required by', kind: 'date' }, NOTES],
  },
  SO: {
    party: 'customer', lines: true, tax: true, termsCode: 'SO-STD',
    fields: [
      REF('Customer PO no.'), REF_DATE('PO date'), SITE,
      { key: 'deliveryDate', label: 'Delivery date', kind: 'date', required: true },
      { key: 'advancePct', label: 'Advance %', kind: 'number' },
      { key: 'paymentTerms', label: 'Payment terms', kind: 'text', span: 2 },
      TERMS, NOTES,
    ],
  },
  PI: {
    party: 'customer', lines: true, tax: true,
    fields: [REF('Customer PO no.'), { key: 'validUntil', label: 'Valid until', kind: 'date', col: 'validUntil' }, { key: 'advancePct', label: 'Advance asked %', kind: 'number' }, NOTES],
  },
  RCPT: {
    party: 'customer', lines: false, tax: false,
    fields: [
      { key: 'amount', label: 'Amount received', kind: 'money', required: true },
      { key: 'mode', label: 'Mode', kind: 'select', options: o(['NEFT', 'NEFT / RTGS'], ['CHEQUE', 'Cheque'], ['UPI', 'UPI'], ['CASH', 'Cash'], ['DD', 'Demand draft']), required: true },
      REF('Cheque / UTR no.'), REF_DATE('Instrument date'),
      { key: 'tdsAmount', label: 'TDS deducted by customer', kind: 'money' },
      { key: 'isAdvance', label: 'Advance (against PI / order)', kind: 'checkbox' },
      { key: 'isDeposit', label: 'Security deposit (liability)', kind: 'checkbox' },
      NOTES,
    ],
  },
  // ── Engineering / MRP / Purchase / Stores / Bills ──
  OBOM: {
    party: 'none', lines: true, tax: false, linesLabel: 'Components',
    fields: [{ key: 'modelName', label: 'Model', kind: 'text', required: true }, { key: 'capacityLph', label: 'Capacity (LPH)', kind: 'number' }, { key: 'drawingNo', label: 'Drawing no.', kind: 'text' }, NOTES],
  },
  ECN: {
    party: 'none', lines: true, tax: false, linesLabel: 'Changed components',
    lineFields: [{ key: 'change', label: 'Change', kind: 'select', options: o(['ADD', 'Add'], ['REMOVE', 'Remove'], ['QTY', 'Quantity']) }],
    fields: [{ key: 'reason', label: 'Reason for change', kind: 'textarea', span: 4, required: true }, NOTES],
  },
  IND: {
    party: 'none', lines: true, tax: false, linesLabel: 'Items required',
    lineFields: [{ key: 'requiredBy', label: 'Required by', kind: 'date' }],
    fields: [{ key: 'kind', label: 'Source', kind: 'select', col: 'kind', options: o(['MANUAL', 'Manual'], ['MRP', 'MRP shortage'], ['REORDER', 'Reorder level']) }, { key: 'department', label: 'Department', kind: 'text' }, NOTES],
  },
  RFQ: {
    party: 'none', lines: true, tax: false,
    fields: [{ key: 'vendorIds', label: 'Vendors (comma-separated codes)', kind: 'text', span: 4, help: 'Each vendor gets the same RFQ; enter their quotes on the comparison sheet.' }, { key: 'dueDate', label: 'Quotes due by', kind: 'date', col: 'dueDate' }, NOTES],
  },
  PO: {
    party: 'vendor', lines: true, tax: true, termsCode: 'PO-STD',
    fields: [
      { key: 'kind', label: 'PO type', kind: 'select', col: 'kind', options: o(['NORMAL', 'Normal'], ['JOB_WORK', 'Job work']), required: true },
      REF('Qtn. no.'), REF_DATE('Qtn. date'), { key: 'dueDate', label: 'Del date', kind: 'date', col: 'dueDate', required: true },
      WH('Deliver to'),
      { key: 'kindAttn', label: 'Kind attn.', kind: 'text', help: 'Leave blank to print the vendor contact person' },
      { key: 'reference', label: 'Reference', kind: 'text' },
      { key: 'gstTerms', label: 'Terms: GST', kind: 'text', span: 2, help: 'Printed on the terms page, e.g. 18% Extra/ At Actual at the time of billing' },
      { key: 'deliveryTerms', label: 'Terms: Delivery', kind: 'text', span: 2 },
      { key: 'paymentTerms', label: 'Terms: Payment', kind: 'text', span: 2 },
      { key: 'otherTerms', label: 'Terms: Others', kind: 'text', span: 2 },
      { key: 'preparedBy', label: 'Prepared by', kind: 'text', help: 'Leave blank to print the name of the user who created the purchase order' },
      { key: 'authorisedBy', label: 'Authorised by', kind: 'text', help: 'Leave blank to print the name of the user who approved the purchase order' },
      TERMS, NOTES,
    ],
  },
  GE: {
    party: 'vendor', lines: true, tax: false,
    fields: [REF('Vendor challan / invoice no.'), REF_DATE('Challan date'), { key: 'vehicleNo', label: 'Vehicle no.', kind: 'text' }, { key: 'transporter', label: 'Transporter', kind: 'text' }, NOTES],
  },
  GRN: {
    party: 'vendor', lines: true, tax: true, stock: 1,
    lineFields: [{ key: 'acceptedQty', label: 'Accepted', kind: 'number' }, { key: 'rejectedQty', label: 'Rejected', kind: 'number' }],
    fields: [REF('Vendor invoice no.'), REF_DATE('Invoice date'), WH('Received into'), NOTES],
  },
  MIS: {
    party: 'none', lines: true, tax: false, stock: -1,
    fields: [WH('Issue from'), { key: 'issuedTo', label: 'Issued to', kind: 'text' }, MACHINE(false, 'For machine / job'), NOTES],
  },
  MRN: { party: 'none', lines: true, tax: false, stock: 1, fields: [WH('Return into'), MACHINE(false, 'From machine / job'), NOTES] },
  GP: {
    party: 'none', lines: true, tax: false,
    fields: [
      { key: 'kind', label: 'Type', kind: 'select', col: 'kind', options: o(['RETURNABLE', 'Returnable'], ['NON_RETURNABLE', 'Non-returnable']), required: true },
      { key: 'partyText', label: 'Issued to (party)', kind: 'text', span: 2, required: true },
      { key: 'expectedReturn', label: 'Expected return', kind: 'date' }, { key: 'vehicleNo', label: 'Vehicle no.', kind: 'text' }, NOTES,
    ],
  },
  JWC: {
    party: 'vendor', lines: true, tax: false, stock: -1,
    fields: [
      { key: 'kind', label: 'Direction', kind: 'select', col: 'kind', options: o(['OUT', 'Sent to job worker'], ['IN', 'Received back']), required: true },
      WH('Store'), { key: 'process', label: 'Process', kind: 'text', help: 'e.g. machining, galvanising' }, { key: 'expectedReturn', label: 'Expected return', kind: 'date' }, NOTES,
    ],
  },
  STR: { party: 'none', lines: true, tax: false, fields: [WH('From location'), { key: 'toWarehouseId', label: 'To location', kind: 'warehouse', col: 'toWarehouseId', required: true }, { key: 'transportRef', label: 'Transport reference', kind: 'text' }, NOTES] },
  STC: {
    party: 'none', lines: true, tax: false, linesLabel: 'Counted items (Qty is the counted quantity)',
    lineFields: [
      { key: 'bookQty', label: 'Book qty', kind: 'number', readOnly: true },
      { key: 'difference', label: 'Difference', kind: 'number', readOnly: true },
      { key: 'recount', label: 'Recount', kind: 'select', options: o(['NO', 'No'], ['YES', 'Recount needed']) },
    ],
    fields: [WH('Store counted'), { key: 'countedBy', label: 'Counted by', kind: 'text', required: true }, NOTES],
  },
  STA: {
    party: 'none', lines: true, tax: false, linesLabel: 'Adjustments (Qty is the adjustment quantity)',
    lineFields: [
      { key: 'direction', label: 'Direction', kind: 'select', options: o(['INCREASE', 'Increase'], ['DECREASE', 'Decrease']) },
      { key: 'bookQty', label: 'Book qty', kind: 'number', readOnly: true },
    ],
    fields: [
      WH('Store'),
      REF('Stock count reference'),
      { key: 'reason', label: 'Adjustment reason', kind: 'textarea', span: 4, required: true },
      { key: 'evidence', label: 'Supporting evidence', kind: 'text', span: 2 },
      NOTES,
    ],
  },
  SCP: {
    party: 'none', lines: true, tax: false, linesLabel: 'Scrapped items',
    lineFields: [{ key: 'recoverableValue', label: 'Recoverable value', kind: 'money' }],
    fields: [
      WH('Scrap from'),
      REF('Production or inventory reference'),
      { key: 'reason', label: 'Scrap reason', kind: 'textarea', span: 4, required: true },
      { key: 'disposal', label: 'Disposal method', kind: 'select', options: o(['', 'Not decided'], ['SALE', 'Sale to scrap buyer'], ['DISPOSE', 'Disposal'], ['REUSE', 'Reuse as material']) },
      NOTES,
    ],
  },
  PB: {
    party: 'vendor', lines: true, tax: true,
    fields: [REF('Vendor bill no.'), REF_DATE('Bill date'), { key: 'dueDate', label: 'Due date', kind: 'date', col: 'dueDate' }, { key: 'reverseCharge', label: 'Reverse charge', kind: 'checkbox', col: 'reverseCharge' }, { key: 'tdsSection', label: 'TDS section', kind: 'select', options: o(['', 'None'], ['194C', '194C contractor'], ['194J', '194J professional'], ['194Q', '194Q purchase of goods']) }, NOTES],
  },
  PDN: { party: 'vendor', lines: true, tax: true, fields: [{ key: 'kind', label: 'Reason', kind: 'select', col: 'kind', options: o(['REJECTION', 'Rejected material'], ['RATE', 'Rate difference'], ['SHORT', 'Short supply']), required: true }, REF('Against bill no.'), NOTES] },
  // ── Production / QC / Dispatch / Billing ──
  JC: {
    party: 'customer', lines: false, tax: false,
    fields: [
      MACHINE(true, 'Machine serial (one job card per machine)'),
      { key: 'modelName', label: 'Model', kind: 'text' },
      { key: 'plannedStart', label: 'Planned start', kind: 'date' },
      { key: 'dueDate', label: 'Due (delivery) date', kind: 'date', col: 'dueDate', required: true },
      { key: 'supervisorId', label: 'Supervisor', kind: 'user' },
      { key: 'quotedCost', label: 'Quoted cost (budget)', kind: 'money' },
      NOTES,
    ],
  },
  RWK: { party: 'none', lines: false, tax: false, fields: [MACHINE(true), { key: 'stage', label: 'Stage', kind: 'select', options: PRODUCTION_STAGES.map((s) => ({ value: s, label: s[0] + s.slice(1).toLowerCase() })) }, { key: 'defect', label: 'Defect', kind: 'textarea', span: 4, required: true }, { key: 'action', label: 'Corrective action', kind: 'textarea', span: 4 }, { key: 'hours', label: 'Rework hours', kind: 'number' }] },
  IQC: {
    party: 'vendor', lines: true, tax: false,
    lineFields: [{ key: 'acceptedQty', label: 'Accepted', kind: 'number' }, { key: 'rejectedQty', label: 'Rejected', kind: 'number' }, { key: 'reason', label: 'Reason', kind: 'text' }],
    fields: [{ key: 'inspector', label: 'Inspector', kind: 'text' }, NOTES],
  },
  FAT: {
    party: 'customer', lines: false, tax: false,
    fields: [
      MACHINE(true),
      { key: 'vacuumMbar', label: 'Vacuum achieved (mbar)', kind: 'number', required: true },
      { key: 'flowLph', label: 'Flow rate (LPH)', kind: 'number', required: true },
      { key: 'outletBdvKv', label: 'Outlet oil BDV (kV)', kind: 'number', required: true },
      { key: 'outletPpm', label: 'Outlet moisture (PPM)', kind: 'number', required: true },
      { key: 'heaterOk', label: 'Heaters & controls OK', kind: 'checkbox' },
      { key: 'witness', label: 'Witnessed by', kind: 'text' },
      NOTES,
    ],
  },
  TC: { party: 'customer', lines: false, tax: false, fields: [MACHINE(true), { key: 'warrantyMonths', label: 'Warranty (months)', kind: 'number', required: true }, NOTES] },
  NCR: {
    party: 'none', lines: false, tax: false,
    fields: [
      REF('Related inspection'),
      MACHINE(false, 'Item or machine serial'),
      { key: 'failure', label: 'Failure description', kind: 'textarea', span: 4, required: true },
      { key: 'rejectedQty', label: 'Rejected quantity', kind: 'number' },
      { key: 'rootCause', label: 'Root cause', kind: 'textarea', span: 4 },
      { key: 'disposition', label: 'Proposed disposition', kind: 'select', options: o(['', 'To be decided'], ['REWORK', 'Rework'], ['SCRAP', 'Scrap'], ['RETURN', 'Return to vendor'], ['USE_AS_IS', 'Use as is, with approval']) },
      { key: 'responsible', label: 'Responsible employee', kind: 'text' },
      { key: 'correctiveAction', label: 'Corrective action', kind: 'textarea', span: 4 },
      { key: 'dueDate', label: 'Target date', kind: 'date', col: 'dueDate' },
      { key: 'retest', label: 'Retest result', kind: 'text', span: 2 },
      NOTES,
    ],
  },
  CAL: {
    party: 'none', lines: false, tax: false,
    fields: [
      REF('Instrument ID'),
      { key: 'instrumentType', label: 'Instrument type', kind: 'text', required: true },
      { key: 'serialNo', label: 'Serial number', kind: 'text' },
      { key: 'provider', label: 'Calibration provider', kind: 'text' },
      { key: 'calibratedOn', label: 'Calibration date', kind: 'date', required: true },
      { key: 'dueDate', label: 'Next due date', kind: 'date', col: 'dueDate', required: true },
      { key: 'certificate', label: 'Calibration certificate', kind: 'text' },
      { key: 'result', label: 'Status', kind: 'select', options: o(['PASSED', 'Passed'], ['FAILED', 'Failed'], ['LIMITED', 'Passed with limitations']), required: true },
      { key: 'observations', label: 'Observations', kind: 'textarea', span: 4 },
      NOTES,
    ],
  },
  PL: { party: 'customer', lines: true, tax: false, lineFields: [{ key: 'boxNo', label: 'Box', kind: 'text' }, { key: 'grossKg', label: 'Gross kg', kind: 'number' }], fields: [SITE, NOTES] },
  DC: {
    party: 'customer', lines: true, tax: true, stock: -1,
    fields: [WH('Dispatch from'), SITE, { key: 'vehicleNo', label: 'Vehicle no.', kind: 'text' }, { key: 'transporter', label: 'Transporter', kind: 'text' }, { key: 'lrNo', label: 'LR no.', kind: 'text' }, NOTES],
  },
  POD: {
    party: 'customer', lines: true, tax: false, linesLabel: 'Delivered items (Qty is the delivered quantity)',
    lineFields: [{ key: 'condition', label: 'Condition', kind: 'select', options: o(['GOOD', 'Good'], ['DAMAGED', 'Damaged'], ['SHORT', 'Short']) }],
    fields: [
      REF('Shipment / challan no.'),
      { key: 'deliveredOn', label: 'Actual delivery date', kind: 'date', required: true },
      { key: 'receivedBy', label: 'Receiving person', kind: 'text', required: true },
      { key: 'shortageNotes', label: 'Shortage or damage notes', kind: 'textarea', span: 4 },
      { key: 'acknowledged', label: 'Customer acknowledgement received', kind: 'checkbox' },
      NOTES,
    ],
  },
  ICR: {
    party: 'customer', lines: false, tax: false,
    fields: [MACHINE(true), SITE, { key: 'installedOn', label: 'Installed on', kind: 'date', required: true }, { key: 'commissionedOn', label: 'Commissioned (warranty starts)', kind: 'date', required: true }, { key: 'warrantyMonths', label: 'Warranty (months)', kind: 'number', required: true }, { key: 'engineer', label: 'Engineer', kind: 'text' }, { key: 'customerRep', label: 'Customer representative', kind: 'text' }, NOTES],
  },
  TI: {
    party: 'customer', lines: true, tax: true,
    fields: [
      { key: 'kind', label: 'Invoice type', kind: 'select', col: 'kind', options: INVOICE_KINDS, required: true },
      REF('Customer PO no.'), REF_DATE('PO date'), SITE,
      { key: 'dueDate', label: 'Due date', kind: 'date', col: 'dueDate' },
      MACHINE(false),
      { key: 'periodFrom', label: 'Rent period from', kind: 'date' }, { key: 'periodTo', label: 'Rent period to', kind: 'date' },
      { key: 'vehicleNo', label: 'Vehicle no. (e-way bill)', kind: 'text' },
      NOTES,
    ],
  },
  CN: { party: 'customer', lines: true, tax: true, fields: [REF('Against invoice no.'), { key: 'reason', label: 'Reason', kind: 'text', span: 2, required: true }, NOTES] },
  DN: { party: 'customer', lines: true, tax: true, fields: [REF('Against invoice no.'), { key: 'reason', label: 'Reason', kind: 'text', span: 2, required: true }, NOTES] },
  // ── Rental ──
  RQ: {
    party: 'customer', lines: true, tax: true, termsCode: 'RENT-STD',
    lineFields: [{ key: 'basis', label: 'Basis', kind: 'select', options: RENT_BASIS }, { key: 'minPeriod', label: 'Min. period', kind: 'number' }],
    fields: [SITE, { key: 'validUntil', label: 'Valid until', kind: 'date', col: 'validUntil' }, { key: 'operatorCharges', label: 'Operator charges / month', kind: 'money' }, { key: 'deposit', label: 'Security deposit', kind: 'money' }, TERMS, NOTES],
  },
  RA: {
    party: 'customer', lines: true, tax: true, termsCode: 'RENT-STD',
    lineFields: [{ key: 'basis', label: 'Basis', kind: 'select', options: RENT_BASIS }],
    fields: [
      SITE,
      { key: 'startDate', label: 'Rental from', kind: 'date', required: true },
      { key: 'endDate', label: 'Rental to (planned)', kind: 'date', required: true },
      { key: 'minDays', label: 'Minimum days', kind: 'number' },
      { key: 'deposit', label: 'Security deposit', kind: 'money' },
      { key: 'operatorCharges', label: 'Operator charges / month', kind: 'money' },
      { key: 'billingDay', label: 'Billing cycle', kind: 'select', options: o(['MONTH_END', 'Calendar month'], ['ANNIVERSARY', 'From start date']) },
      TERMS, NOTES,
    ],
  },
  SD: { party: 'customer', lines: false, tax: false, fields: [{ key: 'amount', label: 'Deposit amount', kind: 'money', required: true }, { key: 'kind', label: 'Entry', kind: 'select', col: 'kind', options: o(['RECEIVED', 'Received'], ['REFUNDED', 'Refunded'], ['ADJUSTED', 'Adjusted against invoice']), required: true }, REF('Cheque / UTR no.'), NOTES] },
  RDC: {
    party: 'customer', lines: true, tax: false,
    lineFields: [{ key: 'itemCode', label: 'Item code', kind: 'text' }],
    fields: [
      SITE, WH('Dispatch from (rental yard)'),
      { key: 'dispatchDate', label: 'Dispatch date', kind: 'date', required: true },
      { key: 'kindAttn', label: 'Kind attn.', kind: 'text' },
      { key: 'buyerPhone', label: 'Buyer phone no.', kind: 'text', help: 'Leave blank to print the customer phone number' },
      { key: 'consigneeName', label: "Consignee's name", kind: 'text', help: 'Leave blank to print the buyer name' },
      { key: 'consigneeAddress', label: "Consignee's address", kind: 'textarea', span: 2, help: 'Leave blank to print the site or shipping address' },
      { key: 'operatorName', label: "Company's operator name", kind: 'text' },
      { key: 'driverDetails', label: "Driver's details", kind: 'text' },
      { key: 'transporter', label: 'Transporter', kind: 'text' },
      { key: 'vehicleNo', label: 'Vehicle no.', kind: 'text' },
      { key: 'lrNo', label: 'L.R. no.', kind: 'text' },
      { key: 'lrDate', label: 'L.R. date', kind: 'date' },
      { key: 'preparedBy', label: 'Prepared by', kind: 'text', help: 'Leave blank to print the name of the user who created the challan' },
      { key: 'receivedBy', label: 'Received by', kind: 'text' },
      NOTES,
    ],
  },
  RRC: { party: 'customer', lines: true, tax: false, fields: [WH('Returned to'), { key: 'returnDate', label: 'Return date', kind: 'date', required: true }, { key: 'hourMeter', label: 'Hour meter reading', kind: 'number' }, NOTES] },
  RIN: {
    party: 'customer', lines: true, tax: false, linesLabel: 'Checklist',
    lineFields: [{ key: 'result', label: 'Result', kind: 'select', options: o(['OK', 'OK'], ['DAMAGED', 'Damaged'], ['MISSING', 'Missing']) }, { key: 'damageCost', label: 'Damage cost', kind: 'money' }],
    fields: [MACHINE(true), { key: 'inspector', label: 'Inspected by', kind: 'text' }, NOTES],
  },
  PDI: {
    party: 'customer', lines: true, tax: false, linesLabel: 'Accessories checklist',
    lineFields: [{ key: 'result', label: 'Result', kind: 'select', options: o(['OK', 'OK'], ['DAMAGED', 'Damaged'], ['MISSING', 'Missing']) }],
    fields: [
      MACHINE(true),
      REF('Rental contract'),
      { key: 'condition', label: 'Equipment condition', kind: 'select', options: o(['GOOD', 'Good'], ['FAIR', 'Fair'], ['NEEDS_REPAIR', 'Needs repair']), required: true },
      { key: 'meter', label: 'Meter reading', kind: 'number' },
      { key: 'existingDamage', label: 'Existing damage', kind: 'textarea', span: 4 },
      { key: 'inspector', label: 'Inspector', kind: 'text' },
      { key: 'release', label: 'Release status', kind: 'select', options: o(['HOLD', 'Hold'], ['RELEASED', 'Released for dispatch']), required: true },
      NOTES,
    ],
  },
  RUS: {
    party: 'customer', lines: false, tax: false,
    fields: [
      MACHINE(true),
      REF('Rental contract'),
      { key: 'usageDate', label: 'Usage date', kind: 'date', required: true },
      { key: 'openingMeter', label: 'Opening meter', kind: 'number', required: true },
      { key: 'closingMeter', label: 'Closing meter', kind: 'number', required: true },
      { key: 'operatingHours', label: 'Operating hours', kind: 'number', help: 'Calculated from the meter readings when both are entered.' },
      { key: 'idleHours', label: 'Idle hours', kind: 'number' },
      { key: 'downtimeHours', label: 'Downtime hours', kind: 'number' },
      { key: 'downtimeReason', label: 'Downtime reason', kind: 'text', span: 2 },
      { key: 'operator', label: 'Operator', kind: 'text' },
      { key: 'confirmed', label: 'Customer confirmation received', kind: 'checkbox' },
      NOTES,
    ],
  },
  MNT: {
    party: 'none', lines: true, tax: false, linesLabel: 'Materials used',
    fields: [
      MACHINE(true),
      { key: 'kind', label: 'Maintenance type', kind: 'select', col: 'kind', options: o(['PREVENTIVE', 'Preventive'], ['BREAKDOWN', 'Breakdown repair'], ['INSPECTION', 'Inspection']), required: true },
      { key: 'issue', label: 'Issue', kind: 'textarea', span: 4, required: true },
      { key: 'scheduledDate', label: 'Scheduled date', kind: 'date' },
      { key: 'technician', label: 'Technician', kind: 'text' },
      { key: 'labourHours', label: 'Labour hours', kind: 'number' },
      { key: 'downtimeHours', label: 'Downtime hours', kind: 'number' },
      { key: 'repairDetails', label: 'Repair details', kind: 'textarea', span: 4 },
      { key: 'testResult', label: 'Test result', kind: 'text', span: 2 },
      { key: 'nextMaintenance', label: 'Next maintenance date', kind: 'date' },
      { key: 'release', label: 'Release', kind: 'select', options: o(['BLOCKED', 'Keep blocked for maintenance'], ['RELEASED', 'Release for use']), required: true },
      NOTES,
    ],
  },
  // ── Service ──
  ST: {
    party: 'customer', lines: false, tax: false,
    fields: [
      MACHINE(false, 'Machine serial'), SITE,
      { key: 'source', label: 'Received via', kind: 'select', options: o(['CALL', 'Call'], ['WHATSAPP', 'WhatsApp'], ['EMAIL', 'E-mail'], ['PORTAL', 'Portal']), required: true },
      { key: 'kind', label: 'Type', kind: 'select', col: 'kind', options: o(['BREAKDOWN', 'Breakdown'], ['FILTRATION', 'On-site oil filtration'], ['OIL_TEST', 'Oil testing'], ['AMC_VISIT', 'AMC visit'], ['INSTALLATION', 'Installation']), required: true },
      { key: 'complaint', label: 'Complaint / requirement', kind: 'textarea', span: 4, required: true },
      { key: 'transformerRef', label: 'Transformer (rating / serial)', kind: 'text', span: 2 },
      { key: 'priority', label: 'Priority', kind: 'select', options: o(['NORMAL', 'Normal'], ['HIGH', 'High'], ['CRITICAL', 'Critical']) },
      { key: 'engineerId', label: 'Engineer', kind: 'user' }, { key: 'visitDate', label: 'Visit date', kind: 'date' }, { key: 'vehicle', label: 'Vehicle', kind: 'text' },
      NOTES,
    ],
  },
  SQ: {
    party: 'customer', lines: true, tax: true,
    fields: [MACHINE(false), SITE, { key: 'filtrationBasis', label: 'Filtration billed', kind: 'select', options: FILTRATION_BASIS }, { key: 'validUntil', label: 'Valid until', kind: 'date', col: 'validUntil' }, TERMS, NOTES],
  },
  SVR: {
    party: 'customer', lines: true, tax: false, linesLabel: 'Spares used',
    fields: [
      MACHINE(false), SITE,
      { key: 'engineerId', label: 'Engineer', kind: 'user', required: true },
      { key: 'visitDate', label: 'Visit date', kind: 'date', required: true },
      { key: 'arrivedAt', label: 'Arrived (HH:MM)', kind: 'text' }, { key: 'leftAt', label: 'Left (HH:MM)', kind: 'text' },
      { key: 'workDone', label: 'Work done', kind: 'textarea', span: 4, required: true },
      { key: 'litresFiltered', label: 'Oil filtered (litres)', kind: 'number' }, { key: 'daysOnSite', label: 'Days on site', kind: 'number' },
      { key: 'customerSignedBy', label: 'Customer signed by', kind: 'text' },
      WH('Spares from (store / van)', false),
      NOTES,
    ],
  },
  OTR: {
    party: 'customer', lines: false, tax: false,
    fields: [
      MACHINE(false), { key: 'transformerRef', label: 'Transformer (rating / serial)', kind: 'text', span: 2, required: true },
      { key: 'sampleDate', label: 'Sample date', kind: 'date', required: true },
      { key: 'bdvBefore', label: 'BDV before (kV)', kind: 'number' }, { key: 'bdvAfter', label: 'BDV after (kV)', kind: 'number' },
      { key: 'ppmBefore', label: 'Moisture before (PPM)', kind: 'number' }, { key: 'ppmAfter', label: 'Moisture after (PPM)', kind: 'number' },
      { key: 'acidityBefore', label: 'Acidity before (mg KOH/g)', kind: 'number' }, { key: 'acidityAfter', label: 'Acidity after', kind: 'number' },
      { key: 'tanDeltaBefore', label: 'Tan delta before', kind: 'number' }, { key: 'tanDeltaAfter', label: 'Tan delta after', kind: 'number' },
      { key: 'iftBefore', label: 'IFT before (mN/m)', kind: 'number' }, { key: 'iftAfter', label: 'IFT after', kind: 'number' },
      { key: 'litresFiltered', label: 'Quantity filtered (L)', kind: 'number' },
      NOTES,
    ],
  },
  AMC: {
    party: 'customer', lines: true, tax: true, linesLabel: 'Machines covered',
    fields: [
      SITE,
      { key: 'startDate', label: 'From', kind: 'date', required: true }, { key: 'endDate', label: 'To', kind: 'date', required: true },
      { key: 'visitsPerYear', label: 'Visits per year', kind: 'number', required: true },
      { key: 'billing', label: 'Billing', kind: 'select', options: o(['UPFRONT', 'Upfront'], ['QUARTERLY', 'Quarterly'], ['HALF_YEARLY', 'Half-yearly']) },
      TERMS, NOTES,
    ],
  },
  // ── Finance ──
  PAY: {
    party: 'vendor', lines: false, tax: false,
    fields: [
      { key: 'amount', label: 'Amount paid', kind: 'money', required: true },
      { key: 'mode', label: 'Mode', kind: 'select', options: o(['NEFT', 'NEFT / RTGS'], ['CHEQUE', 'Cheque'], ['UPI', 'UPI'], ['CASH', 'Cash']), required: true },
      REF('Cheque / UTR no.'), { key: 'tdsAmount', label: 'TDS deducted', kind: 'money' }, { key: 'tdsSection', label: 'TDS section', kind: 'text' }, NOTES,
    ],
  },
  JV: {
    party: 'none', lines: true, tax: false, linesLabel: 'Entries',
    lineFields: [{ key: 'account', label: 'Ledger code', kind: 'text' }, { key: 'debit', label: 'Debit', kind: 'money' }, { key: 'credit', label: 'Credit', kind: 'money' }],
    fields: [{ key: 'narration', label: 'Narration', kind: 'textarea', span: 4, required: true }],
  },
  EXP: {
    party: 'none', lines: true, tax: true, linesLabel: 'Expenses',
    fields: [
      { key: 'kind', label: 'Expense head', kind: 'select', col: 'kind', options: o(['SITE', 'Site expense'], ['TRAVEL', 'Travel'], ['FREIGHT', 'Freight'], ['OFFICE', 'Office'], ['OTHER', 'Other']), required: true },
      { key: 'paidBy', label: 'Paid by', kind: 'text' }, MACHINE(false, 'For machine (costing)'), REF('Bill no.'), NOTES,
    ],
  },
};

export function docForm(code: string): DocFormDef {
  const f = DOC_FORMS[code];
  if (!f) throw new DomainError(`No form for document type ${code}.`);
  return f;
}

/** Required-field and option checks for a document's header. Returns field → message. */
export function validateDocFields(code: string, values: Record<string, unknown>): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const f of docForm(code).fields) {
    const v = values[f.key];
    const empty = v === undefined || v === null || v === '';
    if (f.required && empty && f.kind !== 'checkbox') errors[f.key] = `${f.label} is required.`;
    if (!empty && f.kind === 'select' && f.options && !f.options.some((op) => op.value === v)) errors[f.key] = `${f.label} has an invalid choice.`;
    if (!empty && (f.kind === 'number' || f.kind === 'money') && !/^-?\d+(\.\d+)?$/.test(String(v))) errors[f.key] = `${f.label} must be a number.`;
    if (!empty && f.kind === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(String(v))) errors[f.key] = `${f.label} must be a date.`;
  }
  return errors;
}
