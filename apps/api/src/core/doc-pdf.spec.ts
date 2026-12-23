import { describe, expect, it, vi } from 'vitest';
import { DOC_TYPES } from '@sumesh/domain';
import { renderGenericDocument } from './generic-doc-pdf.js';
import { renderPurchaseOrder } from './purchase-order-pdf.js';
import { RETURNABLE_CHALLAN_REMARK, renderReturnableChallan } from './returnable-challan-pdf.js';
import { DocPdfService } from './doc-pdf.service.js';

function countPdfPages(buf: Buffer): number {
  const matches = buf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g);
  return matches ? matches.length : 0;
}

const BASE_COMPANY = {
  legalName: 'Sumesh Petroleum Pvt. Ltd.',
  gstin: '24ABACS2821F1ZT',
  pan: 'ABACS2821F',
  cin: 'U29309GJ2018PTC102237',
  addressLine1: '226-227, G.I.D.C. Estate, Makarpura',
  addressLine2: null,
  city: 'Vadodara',
  pincode: '390010',
  stateName: 'Gujarat',
  phone: '+91-265-2656545',
  email: 'info@sumesh.in',
  bankName: 'HDFC Bank',
  bankAccountNo: '50200012345678',
  bankIfsc: 'HDFC0000123',
  bankBranch: 'Makarpura',
  einvoiceApplicable: false,
  letterheadFooter: 'Subject to Vadodara Jurisdiction.',
};

describe('Unified print PDFs', () => {
  it('renders Purchase Order with letterhead, items, and terms page', async () => {
    const buf = await renderPurchaseOrder({
      companyName: BASE_COMPANY.legalName,
      companyGstin: BASE_COMPANY.gstin,
      companyPan: BASE_COMPANY.pan,
      useLetterheadImage: true,
      letterheadAddress: ['Vadodara-390010, Gujarat'],
      poNo: 'SP/PO/26-27/0001',
      poDate: '22/12/2026',
      poDateFooter: '22-12-2026',
      vendorCode: 'V001',
      vendorGstin: '24AAAAA0000A1Z5',
      vendorName: 'Gujarat Industrial Spares',
      vendorAddress: 'GIDC Makarpura, Vadodara',
      kindAttn: 'Ramesh Patel',
      reference: 'Email',
      quotationNo: 'Q-101',
      quotationDate: '20/12/2026',
      deliveryDate: '30-12-2026',
      lines: [
        { no: 1, details: 'Vacuum Pump 500 LPH', hsn: '8414', gst: '18', uom: 'Nos.', qty: '2.000', rate: '15,000.000', amount: '30000.00', qtyValue: 2 },
      ],
      totalQty: '2.000',
      totals: [
        { label: 'Basic Amount', amount: '30000.00' },
        { label: 'Sub Total', amount: '30000.00' },
        { label: 'CGST(9.00%)', amount: '2700.00' },
        { label: 'SGST(9.00%)', amount: '2700.00' },
        { label: 'Grand Total', amount: '35400.00' },
      ],
      grandTotal: '35400.00',
      terms: [{ label: 'Payment', value: '30 days' }],
      otherTerms: '',
      signatureName: 'Sumesh Petroleum',
      preparedBy: 'Rahul',
      authorisedBy: 'Admin',
      watermark: null,
    });
    expect(buf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(countPdfPages(buf)).toBe(2);
  });

  it('renders Returnable Challan with letterhead and footer', async () => {
    const buf = await renderReturnableChallan({
      title: 'RETURNABLE CHALLAN',
      companyName: BASE_COMPANY.legalName,
      companyGstin: BASE_COMPANY.gstin,
      companyPan: BASE_COMPANY.pan,
      useLetterheadImage: true,
      letterheadAddress: ['Vadodara-390010, Gujarat'],
      challanNo: 'SP/RDC/26-27/0001',
      challanDate: '22/12/2026',
      buyerName: 'GETCO Substation',
      buyerAddress: 'Gotri Road, Vadodara',
      buyerPhone: '9876543210',
      buyerGstin: '24AAACG1234A1Z5',
      kindAttn: 'Site Engineer',
      consigneeName: 'GETCO Substation',
      consigneeAddress: 'Gotri Road, Vadodara',
      lines: [
        { no: 1, itemCode: 'M-6000', details: 'Transformer Oil Filtration Plant\nSR NO : SP-6000-01', hsn: '8421', uom: 'Nos.', qty: '1.000' },
      ],
      extraRemark: RETURNABLE_CHALLAN_REMARK,
      operatorName: 'Suresh',
      driverDetails: 'Mahesh 9999999999',
      signatureName: 'Sumesh Petroleum Pvt. Ltd.',
      transporter: 'Self',
      vehicleNo: 'GJ-06-AB-1234',
      lrNoDate: 'LR-11 22/12/2026',
      preparedBy: 'rahul',
      receivedBy: '',
      watermark: null,
    });
    expect(buf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(countPdfPages(buf)).toBe(1);
  });

  it('renders Tax Invoice with unified header, rupee formatting, bank block, and footer', async () => {
    const buf = await renderGenericDocument({
      docType: 'TI',
      title: 'TAX INVOICE',
      docLabel: 'Tax Invoice',
      docNo: 'SP/TI/26-27/0005',
      docDateSlash: '22/12/2026',
      docDateDash: '22-12-2026',
      companyName: BASE_COMPANY.legalName,
      companyGstin: BASE_COMPANY.gstin,
      companyPan: BASE_COMPANY.pan,
      companyCin: BASE_COMPANY.cin,
      useLetterheadImage: true,
      letterheadAddress: ['Vadodara-390010, Gujarat'],
      letterheadFooter: BASE_COMPANY.letterheadFooter,
      partyKind: 'customer',
      partyCode: 'C001',
      partyName: 'Gujarat Power Transmission Ltd.',
      partyAddress: 'Sector 16, Gandhinagar, Gujarat',
      partyPhone: '079-23221100',
      partyGstin: '24AAACG0001A1Z2',
      kindAttn: 'Procurement Head',
      consigneeName: 'Wanakbori TPS Site',
      consigneeAddress: 'Wanakbori, Kheda, Gujarat',
      headerMeta: [
        { label: 'Tax Invoice No.', value: 'SP/TI/26-27/0005', bold: true },
        { label: 'Tax Invoice Date', value: '22/12/2026' },
        { label: 'Place of Supply', value: 'Gujarat (24)' },
        { label: 'Customer PO no.', value: 'GPTL/PO/99' },
      ],
      extraMeta: [],
      subject: 'Supply of 6000 LPH High Vacuum Transformer Oil Filtration Machine',
      isTax: true,
      isJournal: false,
      lines: [
        {
          no: 1,
          itemCode: 'TOFP-6000',
          details: '6000 LPH High Vacuum Transformer Oil Filtration Machine\nSr. No.: SP-2026-044',
          hsn: '84212900',
          uom: 'Nos.',
          qty: '1.00',
          qtyValue: 1,
          rate: '12,50,000.00',
          discountPct: '5',
          gstPct: '18',
          amount: '11,87,500.00',
          extra: {},
        },
      ],
      extraLineCols: [],
      totalQty: '1.00',
      totals: [
        { label: 'Basic Amount', amount: '₹12,50,000.00' },
        { label: 'Discount', amount: '-₹62,500.00' },
        { label: 'Taxable Value', amount: '₹11,87,500.00' },
        { label: 'CGST', amount: '₹1,06,875.00' },
        { label: 'SGST', amount: '₹1,06,875.00' },
        { label: 'Grand Total', amount: '₹14,01,250.00', bold: true },
      ],
      grandTotal: '1401250.00',
      reverseCharge: false,
      adjustedTotal: '0',
      balanceDue: '1401250.00',
      tdsAmount: '0',
      sections: [{ label: 'Technical specification', text: 'Vacuum: 0.5 mbar, Heating: 108 kW thermostatically controlled.' }],
      terms: 'Warranty 12 months from commissioning.',
      notes: 'Dispatch with test certificates.',
      bankText: 'Bank Details : HDFC Bank · A/c No. 50200012345678 · IFSC HDFC0000123 · Branch: Makarpura',
      irn: null,
      signatureName: 'Sumesh Petroleum Pvt. Ltd.',
      preparedBy: 'Rahul Sharma',
      authorisedBy: 'Admin',
      watermark: null,
    });
    expect(buf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(countPdfPages(buf)).toBe(1);
  });

  it('paginates multi-page Quotations cleanly with repeated header and page footer', async () => {
    const manyLines = Array.from({ length: 42 }, (_, idx) => ({
      no: idx + 1,
      itemCode: `ITEM-${idx + 1}`,
      details: `Precision Cartridge Filter Element Type ${idx + 1} with Viton O-Ring Seal`,
      hsn: '84219900',
      uom: 'Nos.',
      qty: '2.00',
      qtyValue: 2,
      rate: '4,500.00',
      discountPct: '',
      gstPct: '18',
      amount: '9,000.00',
      extra: {},
    }));
    const buf = await renderGenericDocument({
      docType: 'QTN',
      title: 'QUOTATION',
      docLabel: 'Quotation',
      docNo: 'SP/QTN/26-27/0012',
      docDateSlash: '22/12/2026',
      docDateDash: '22-12-2026',
      companyName: 'Sumesh Petroleum',
      companyGstin: '24AHLPS7551A1ZC',
      companyPan: 'AHLPS7551A',
      useLetterheadImage: false,
      letterheadAddress: ['226-227 GIDC Makarpura', 'Vadodara-390010, Gujarat'],
      partyKind: 'customer',
      partyName: 'Torrent Power Ltd.',
      partyAddress: 'Ahmedabad, Gujarat',
      partyPhone: '',
      partyGstin: '24AAACT0001A1Z1',
      kindAttn: '',
      consigneeName: '',
      consigneeAddress: '',
      headerMeta: [
        { label: 'Quotation No.', value: 'SP/QTN/26-27/0012', bold: true },
        { label: 'Quotation Date', value: '22/12/2026' },
      ],
      extraMeta: [],
      subject: 'Annual Spares Offer',
      isTax: true,
      isJournal: false,
      lines: manyLines,
      extraLineCols: [],
      totalQty: '84.00',
      totals: [
        { label: 'Taxable Value', amount: '₹3,78,000.00' },
        { label: 'CGST', amount: '₹34,020.00' },
        { label: 'SGST', amount: '₹34,020.00' },
        { label: 'Grand Total', amount: '₹4,46,040.00', bold: true },
      ],
      grandTotal: '446040.00',
      reverseCharge: false,
      adjustedTotal: '0',
      balanceDue: '446040.00',
      tdsAmount: '0',
      sections: [],
      terms: 'Delivery ex-works within 2 weeks.',
      notes: '',
      bankText: '',
      signatureName: 'Sumesh Petroleum',
      preparedBy: 'Rahul',
      authorisedBy: '',
      watermark: 'DRAFT',
    });
    expect(buf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(countPdfPages(buf)).toBeGreaterThanOrEqual(2);
  });

  it('routes all DocPdfService types through unified renderer and logs PRINT audit', async () => {
    const log = vi.fn().mockResolvedValue(undefined);
    const baseDoc = {
      id: 'doc-1',
      docNo: 'SP/DOC/26-27/0001',
      revision: 0,
      docDate: new Date('2026-12-22'),
      status: 'APPROVED',
      stage: null,
      kind: 'FILTRATION',
      partyName: 'Sample Party',
      partyGstin: '24AAAAA0000A1Z5',
      billingAddress: 'Vadodara',
      shippingAddress: null,
      placeOfSupply: '24',
      isInterState: false,
      reverseCharge: false,
      refNo: 'REF-1',
      refDate: new Date('2026-12-20'),
      dueDate: new Date('2026-12-30'),
      validUntil: null,
      subject: 'Test Subject',
      terms: 'Standard terms',
      notes: 'Sample remarks',
      warehouseId: null,
      toWarehouseId: null,
      vendorId: null,
      customerId: null,
      siteId: null,
      createdById: null,
      approvedById: null,
      subtotal: '1000',
      discountTotal: '0',
      taxableTotal: '1000',
      cgstTotal: '90',
      sgstTotal: '90',
      igstTotal: '0',
      roundOff: '0',
      grandTotal: '1180',
      adjustedTotal: '0',
      balanceDue: '1180',
      tdsAmount: '0',
      irn: null,
      irnAckNo: null,
      irnAckDate: null,
      signedQr: null,
      ewbNo: null,
      data: { transformerRef: '10 MVA 66kV', sampleDate: '2026-12-21', bdvBefore: 22, bdvAfter: 65, narration: 'Journal test' },
      company: BASE_COMPANY,
      machine: { serialNumber: 'SP-01', equipmentCode: 'EQ-01', name: '6000 LPH', model: 'HV-6000' },
      customer: null,
      vendor: null,
      site: null,
      lines: [
        {
          lineNo: 1,
          description: 'Filter Cartridge',
          hsn: '8421',
          uom: 'NOS',
          qty: '2',
          rate: '500',
          discountPct: '0',
          taxRatePct: '18',
          taxable: '1000',
          serialNo: null,
          data: { account: '4001', debit: '1000', credit: '0', bookQty: '5', difference: '-3', recount: 'NO' },
          item: { productCode: 'FC-01', hsnCode: '8421', uom: 'NOS' },
          machine: null,
        },
      ],
    };

    const prisma = {
      doc: { findFirst: vi.fn() },
      docLine: { findMany: vi.fn().mockResolvedValue(baseDoc.lines) },
      vendor: { findUnique: vi.fn().mockResolvedValue(null) },
      customer: { findUnique: vi.fn().mockResolvedValue(null) },
      customerSite: { findUnique: vi.fn().mockResolvedValue(null) },
      user: { findUnique: vi.fn().mockResolvedValue(null), findMany: vi.fn().mockResolvedValue([]) },
      warehouse: { findMany: vi.fn().mockResolvedValue([]) },
    };
    const svc = new DocPdfService(prisma as never, { log } as never);
    const ctx = { companyId: 'comp-1', user: { id: 'user-1' } } as never;

    for (const type of ['PO', 'RDC', 'TI', 'QTN', 'STC', 'OTR', 'JV', 'STR']) {
      prisma.doc.findFirst.mockResolvedValueOnce({ ...baseDoc, docType: type });
      const res = await svc.render(ctx, type, 'doc-1');
      expect(res.buffer.subarray(0, 5).toString('ascii')).toBe('%PDF-');
      expect(res.fileName.endsWith('.pdf')).toBe(true);
      expect(log).toHaveBeenCalledWith(expect.objectContaining({ module: DOC_TYPES[type]!.module, action: 'PRINT', entityType: `Doc:${type}` }));
    }
  });
});
