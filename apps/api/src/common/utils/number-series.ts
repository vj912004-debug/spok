import type { PrismaClient } from '@prisma/client';

type Tx = Omit<PrismaClient, '$connect' | '$disconnect' | '$on' | '$transaction' | '$extends'>;

/** Spec-aligned document types → NumberSeries.documentType */
export const DOC_TYPES = {
  QUOTATION: 'QUOTATION',
  SALES_ORDER: 'SALES_ORDER',
  WORK_ORDER: 'WORK_ORDER',
  PRODUCTION: 'PRODUCTION',
  PURCHASE_ORDER: 'PURCHASE_ORDER',
  GRN: 'GRN',
  INVOICE: 'INVOICE',
  INVOICE_RENTAL: 'INVOICE_RENTAL',
  INVOICE_SERVICE: 'INVOICE_SERVICE',
  INVOICE_PURCHASE: 'INVOICE_PURCHASE',
  RECEIPT: 'RECEIPT',
  PAYMENT: 'PAYMENT',
  EXPENSE: 'EXPENSE',
  JOURNAL: 'JOURNAL',
  TICKET: 'TICKET',
  AMC: 'AMC',
  JOB_WORK: 'JOB_WORK',
  JOB_CARD: 'JOB_CARD',
  LEAD: 'LEAD',
  CUSTOMER: 'CUSTOMER',
  PRODUCT: 'PRODUCT',
  CHALLAN: 'CHALLAN',
  QC: 'QC',
  EQUIPMENT: 'EQUIPMENT',
  BOM: 'BOM',
  PR: 'PR',
  RFQ: 'RFQ',
  VENDOR_QUOTE: 'VENDOR_QUOTE',
  RENTAL_BOOKING: 'RENTAL_BOOKING',
  RENTAL_AGREEMENT: 'RENTAL_AGREEMENT',
  STOCK: 'STOCK',
  SKU: 'SKU',
  ACTIVITY: 'ACTIVITY',
  MATERIAL_ISSUE: 'MATERIAL_ISSUE',
  FG_RECEIPT: 'FG_RECEIPT',
  CREDIT_NOTE: 'CREDIT_NOTE',
  DEBIT_NOTE: 'DEBIT_NOTE',
  OIL_SAMPLE: 'OIL_SAMPLE',
  TENDER: 'TENDER',
  EXPORT: 'EXPORT',
  EMD: 'EMD',
  PRICE_LIST: 'PRICE_LIST',
  COMMISSIONING: 'COMMISSIONING',
  GIR: 'GIR',
  RETURN_RECEIPT: 'RETURN_RECEIPT',
  SUPPLIER_BILL: 'SUPPLIER_BILL',
  PROFORMA: 'PROFORMA',
} as const;

const DEFAULTS: Record<string, { prefix: string; yearPrefix: boolean }> = {
  QUOTATION: { prefix: 'QT', yearPrefix: true },
  SALES_ORDER: { prefix: 'SO', yearPrefix: true },
  WORK_ORDER: { prefix: 'WO', yearPrefix: true },
  PRODUCTION: { prefix: 'MO', yearPrefix: true },
  PURCHASE_ORDER: { prefix: 'PO', yearPrefix: true },
  GRN: { prefix: 'GRN', yearPrefix: true },
  INVOICE: { prefix: 'INV', yearPrefix: true },
  INVOICE_RENTAL: { prefix: 'RINV', yearPrefix: true },
  INVOICE_SERVICE: { prefix: 'SINV', yearPrefix: true },
  INVOICE_PURCHASE: { prefix: 'PINV', yearPrefix: true },
  RECEIPT: { prefix: 'RC', yearPrefix: true },
  PAYMENT: { prefix: 'PAY', yearPrefix: true },
  EXPENSE: { prefix: 'EXP', yearPrefix: true },
  JOURNAL: { prefix: 'JV', yearPrefix: true },
  TICKET: { prefix: 'TKT', yearPrefix: true },
  AMC: { prefix: 'AMC', yearPrefix: true },
  JOB_WORK: { prefix: 'JW', yearPrefix: true },
  JOB_CARD: { prefix: 'JC', yearPrefix: true },
  LEAD: { prefix: 'LEAD', yearPrefix: true },
  CUSTOMER: { prefix: 'CUST', yearPrefix: false },
  PRODUCT: { prefix: 'PRD', yearPrefix: false },
  CHALLAN: { prefix: 'DC', yearPrefix: true },
  QC: { prefix: 'QC', yearPrefix: true },
  EQUIPMENT: { prefix: 'EQP', yearPrefix: false },
  BOM: { prefix: 'BOM', yearPrefix: true },
  PR: { prefix: 'PR', yearPrefix: true },
  RFQ: { prefix: 'RFQ', yearPrefix: true },
  VENDOR_QUOTE: { prefix: 'VQ', yearPrefix: true },
  RENTAL_BOOKING: { prefix: 'RNT', yearPrefix: true },
  RENTAL_AGREEMENT: { prefix: 'RAG', yearPrefix: true },
  STOCK: { prefix: 'STK', yearPrefix: true },
  SKU: { prefix: 'SKU', yearPrefix: false },
  ACTIVITY: { prefix: 'ACT', yearPrefix: true },
  MATERIAL_ISSUE: { prefix: 'MI', yearPrefix: true },
  FG_RECEIPT: { prefix: 'FG', yearPrefix: true },
  CREDIT_NOTE: { prefix: 'CN', yearPrefix: true },
  DEBIT_NOTE: { prefix: 'DN', yearPrefix: true },
  OIL_SAMPLE: { prefix: 'OIL', yearPrefix: true },
  TENDER: { prefix: 'TDR', yearPrefix: true },
  EXPORT: { prefix: 'EXP', yearPrefix: true },
  EMD: { prefix: 'EMD', yearPrefix: true },
  PRICE_LIST: { prefix: 'PL', yearPrefix: false },
  COMMISSIONING: { prefix: 'COM', yearPrefix: true },
  GIR: { prefix: 'GIR', yearPrefix: true },
  RETURN_RECEIPT: { prefix: 'RR', yearPrefix: true },
  SUPPLIER_BILL: { prefix: 'SB', yearPrefix: true },
  PROFORMA: { prefix: 'PI', yearPrefix: true },
  VENDOR: { prefix: 'VEN', yearPrefix: false },
  WAREHOUSE: { prefix: 'WH', yearPrefix: false },
};

function fyLabel(d = new Date()) {
  // Indian FY April–March
  const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  const yy = String(y).slice(-2);
  const nn = String(y + 1).slice(-2);
  return `${yy}${nn}`;
}

/** Tables that may already hold seeded/manual codes outside NumberSeries. */
const CODE_UNIQUENESS: Partial<Record<string, { table: string; column: string }>> = {
  PRODUCT: { table: 'Product', column: 'productCode' },
  CUSTOMER: { table: 'Customer', column: 'customerCode' },
  LEAD: { table: 'Lead', column: 'leadCode' },
  QUOTATION: { table: 'Quotation', column: 'quotationNo' },
  SALES_ORDER: { table: 'SalesOrder', column: 'orderNo' },
  INVOICE: { table: 'Invoice', column: 'invoiceNo' },
  INVOICE_RENTAL: { table: 'Invoice', column: 'invoiceNo' },
  INVOICE_SERVICE: { table: 'Invoice', column: 'invoiceNo' },
  INVOICE_PURCHASE: { table: 'Invoice', column: 'invoiceNo' },
  PAYMENT: { table: 'Payment', column: 'paymentNo' },
  RECEIPT: { table: 'Payment', column: 'paymentNo' },
  JOURNAL: { table: 'JournalEntry', column: 'voucherNo' },
  EXPENSE: { table: 'Expense', column: 'expenseNo' },
  EQUIPMENT: { table: 'RentalEquipment', column: 'equipmentCode' },
  BOM: { table: 'Bom', column: 'bomNo' },
  PRODUCTION: { table: 'ProductionOrder', column: 'productionNo' },
  TENDER: { table: 'Tender', column: 'tenderNo' },
  PRICE_LIST: { table: 'PriceList', column: 'code' },
  CHALLAN: { table: 'DispatchChallan', column: 'challanNo' },
  GIR: { table: 'GateInward', column: 'girNo' },
  RETURN_RECEIPT: { table: 'ReturnReceipt', column: 'receiptNo' },
  SUPPLIER_BILL: { table: 'SupplierBill', column: 'billNo' },
  PROFORMA: { table: 'ProformaInvoice', column: 'piNo' },
  CREDIT_NOTE: { table: 'Invoice', column: 'invoiceNo' },
  DEBIT_NOTE: { table: 'Invoice', column: 'invoiceNo' },
  QC: { table: 'QualityInspection', column: 'inspectionNo' },
  TICKET: { table: 'ServiceRequest', column: 'requestNo' },
  JOB_CARD: { table: 'JobCard', column: 'jobCardNo' },
  AMC: { table: 'AmcContract', column: 'contractNo' },
  RENTAL_BOOKING: { table: 'RentalBooking', column: 'bookingNo' },
  ACTIVITY: { table: 'Activity', column: 'activityCode' },
  VENDOR: { table: 'Vendor', column: 'vendorCode' },
  WAREHOUSE: { table: 'Warehouse', column: 'code' },
};

function formatDocNo(prefix: string, yearPrefix: boolean, n: number, padLength: number) {
  const padded = String(n).padStart(padLength || 4, '0');
  if (yearPrefix) return `${prefix}-${fyLabel()}-${padded}`;
  return `${prefix}-${padded}`;
}

async function codeExists(tx: Tx, documentType: string, code: string): Promise<boolean> {
  const lookup = CODE_UNIQUENESS[documentType];
  if (!lookup) return false;
  const rows = await tx.$queryRawUnsafe<{ exists: boolean }[]>(
    `SELECT EXISTS(SELECT 1 FROM "${lookup.table}" WHERE "${lookup.column}" = $1) AS exists`,
    code,
  );
  return Boolean(rows[0]?.exists);
}

/**
 * Allocates next document number from NumberSeries with row lock.
 * Format: PREFIX-FY-0001 when yearPrefix, else PREFIX-0001.
 * Skips codes already present (e.g. seeded PRD-0001) so creates never 500 on uniqueness.
 */
export async function allocateDocumentNo(tx: Tx, documentType: string): Promise<string> {
  const def = DEFAULTS[documentType] ?? { prefix: documentType.slice(0, 3), yearPrefix: true };
  let series = await tx.numberSeries.findUnique({ where: { documentType } });
  if (!series) {
    series = await tx.numberSeries.create({
      data: {
        documentType,
        prefix: def.prefix,
        yearPrefix: def.yearPrefix,
        nextNumber: 1,
        padLength: 4,
      },
    });
  }

  const locked = await tx.$queryRawUnsafe<{ id: string; prefix: string; yearPrefix: boolean; nextNumber: number; padLength: number }[]>(
    `SELECT id, prefix, "yearPrefix", "nextNumber", "padLength" FROM "NumberSeries" WHERE id = $1 FOR UPDATE`,
    series.id,
  );
  const row = locked[0] ?? series;
  let n = row.nextNumber;
  const pad = row.padLength || 4;
  let code = formatDocNo(row.prefix, row.yearPrefix, n, pad);

  // Advance past any codes that already exist (seed / manual inserts).
  for (let i = 0; i < 500 && (await codeExists(tx, documentType, code)); i++) {
    n += 1;
    code = formatDocNo(row.prefix, row.yearPrefix, n, pad);
  }

  await tx.numberSeries.update({
    where: { id: row.id },
    data: { nextNumber: n + 1 },
  });
  return code;
}
