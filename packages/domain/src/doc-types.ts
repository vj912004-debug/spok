import { DomainError } from './errors';
/**
 * Registry of every document type in the system. It drives number series,
 * document links (the chain strip), global search labels and web routes.
 * `phase` says in which build phase the screens arrive.
 */
export type ModuleKey =
  | 'masters' | 'crm' | 'sales' | 'engineering' | 'mrp' | 'purchase' | 'stores' | 'production'
  | 'qc' | 'bills' | 'dispatch' | 'billing' | 'rental' | 'service' | 'costing' | 'finance'
  | 'statutory' | 'hr' | 'machines';

export type DocTypeDef = {
  code: string;
  label: string;
  /** number-series prefix */
  prefix: string;
  module: ModuleKey;
  /** web list route; the record is `${route}/${id}` */
  route: string;
  phase: number;
};

const T = (code: string, label: string, prefix: string, module: ModuleKey, route: string, phase: number): DocTypeDef => ({
  code, label, prefix, module, route, phase,
});

export const DOC_TYPE_LIST: DocTypeDef[] = [
  // Sales & CRM
  T('LEAD', 'Lead', 'LD', 'crm', '/crm/leads', 2),
  T('ENQ', 'Enquiry', 'ENQ', 'crm', '/crm/enquiries', 2),
  T('TND', 'Tender', 'TND', 'crm', '/crm/tenders', 2),
  T('QTN', 'Quotation', 'QTN', 'sales', '/sales/quotations', 2),
  T('CPO', 'Customer PO', 'CPO', 'sales', '/sales/customer-pos', 2),
  T('SO', 'Sales Order', 'SO', 'sales', '/sales/sales-orders', 2),
  T('PI', 'Proforma Invoice', 'PI', 'sales', '/sales/proforma', 2),
  T('RCPT', 'Receipt', 'RCT', 'finance', '/finance/receipts', 2),
  // Engineering / MRP / Purchase / Stores / Bills
  T('OBOM', 'Order BOM', 'BOM', 'engineering', '/engineering/order-boms', 3),
  T('ECN', 'Engineering Change Note', 'ECN', 'engineering', '/engineering/ecn', 3),
  T('IND', 'Purchase Indent', 'IND', 'mrp', '/mrp/indents', 3),
  T('RFQ', 'Request for Quotation', 'RFQ', 'purchase', '/purchase/rfqs', 3),
  T('PO', 'Purchase Order', 'PO', 'purchase', '/purchase/purchase-orders', 3),
  T('GE', 'Gate Entry', 'GE', 'stores', '/stores/gate-entry', 3),
  T('GRN', 'Goods Receipt Note', 'GRN', 'stores', '/stores/grn', 3),
  T('MIS', 'Material Issue Slip', 'MIS', 'stores', '/stores/issues', 3),
  T('MRN', 'Material Return', 'MRN', 'stores', '/stores/returns', 3),
  T('GP', 'Gate Pass', 'GP', 'stores', '/stores/gate-pass', 3),
  T('JWC', 'Job-work Challan', 'JWC', 'stores', '/stores/job-work', 3),
  T('STR', 'Stock Transfer', 'STR', 'stores', '/stores/transfers', 3),
  T('STC', 'Physical Stock Count', 'STC', 'stores', '/stores/counts', 3),
  T('STA', 'Stock Adjustment', 'STA', 'stores', '/stores/adjustments', 3),
  T('SCP', 'Scrap Note', 'SCP', 'stores', '/stores/scrap', 3),
  T('PB', 'Purchase Bill', 'PB', 'bills', '/bills/purchase-bills', 3),
  T('PDN', 'Purchase Debit Note', 'PDN', 'bills', '/bills/debit-notes', 3),
  // Production / QC / Dispatch / Billing
  T('JC', 'Job Card', 'JC', 'production', '/production/job-cards', 4),
  T('RWK', 'Rework Note', 'RWK', 'production', '/production/rework', 4),
  T('IQC', 'Incoming QC', 'IQC', 'qc', '/qc/incoming', 4),
  T('FAT', 'FAT Report', 'FAT', 'qc', '/qc/fat', 4),
  T('TC', 'Test Certificate', 'TC', 'qc', '/qc/certificates', 4),
  T('NCR', 'Non-conformance', 'NCR', 'qc', '/qc/non-conformance', 4),
  T('CAL', 'Calibration', 'CAL', 'qc', '/qc/calibration', 4),
  T('PL', 'Packing List', 'PL', 'dispatch', '/dispatch/packing', 4),
  T('DC', 'Delivery Challan', 'DC', 'dispatch', '/dispatch/challans', 4),
  T('ICR', 'Installation & Commissioning', 'ICR', 'dispatch', '/dispatch/installations', 4),
  T('POD', 'Proof of Delivery', 'POD', 'dispatch', '/dispatch/proof-of-delivery', 4),
  T('TI', 'Tax Invoice', 'TI', 'billing', '/billing/invoices', 4),
  T('CN', 'Credit Note', 'CN', 'billing', '/billing/credit-notes', 4),
  T('DN', 'Debit Note', 'DN', 'billing', '/billing/debit-notes', 4),
  // Rental
  T('RQ', 'Rental Quotation', 'RQ', 'rental', '/rental/quotations', 5),
  T('RA', 'Rental Agreement', 'RA', 'rental', '/rental/agreements', 5),
  T('SD', 'Security Deposit', 'SD', 'rental', '/rental/deposits', 5),
  T('RDC', 'Returnable Delivery Challan', 'RDC', 'rental', '/rental/challans', 5),
  T('RRC', 'Return Challan', 'RRC', 'rental', '/rental/returns', 5),
  T('RIN', 'Return Inspection', 'RIN', 'rental', '/rental/inspections', 5),
  T('PDI', 'Pre-dispatch Inspection', 'PDI', 'rental', '/rental/pre-dispatch', 5),
  T('RUS', 'Rental Usage', 'RUS', 'rental', '/rental/usage', 5),
  T('MNT', 'Equipment Maintenance', 'MNT', 'rental', '/rental/maintenance', 5),
  // Service
  T('ST', 'Service Ticket', 'ST', 'service', '/service/tickets', 6),
  T('SQ', 'Service Quotation', 'SQ', 'service', '/service/quotations', 6),
  T('SVR', 'Service Visit Report', 'SVR', 'service', '/service/visits', 6),
  T('OTR', 'Oil Test Report', 'OTR', 'service', '/service/oil-tests', 6),
  T('AMC', 'AMC Contract', 'AMC', 'service', '/service/amc', 6),
  // Finance
  T('PAY', 'Payment', 'PAY', 'finance', '/finance/payments', 7),
  T('JV', 'Journal Voucher', 'JV', 'finance', '/finance/journal', 7),
  T('EXP', 'Expense', 'EXP', 'finance', '/finance/expenses', 7),
];

export const DOC_TYPES: Record<string, DocTypeDef> = Object.fromEntries(DOC_TYPE_LIST.map((d) => [d.code, d]));

export function docType(code: string): DocTypeDef {
  const d = DOC_TYPES[code];
  if (!d) throw new DomainError(`Unknown document type ${code}.`);
  return d;
}

/** Web link to one document. */
export const docHref = (code: string, id: string) => `${docType(code).route}/${id}`;
