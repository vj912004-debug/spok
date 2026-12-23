import { Injectable } from '@nestjs/common';
import { createRequire } from 'node:module';
import { DOC_FORMS, DOC_TYPES, formatDate, formatIndianNumber, GST_STATES, finalPrintAllowed } from '@sumesh/domain';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import type { Ctx } from './company-context.js';
import { notFound } from './business-error.js';
import { RETURNABLE_CHALLAN_REMARK, challanDate, challanQty, challanUom, renderReturnableChallan } from './returnable-challan-pdf.js';
import { poNumber, renderPurchaseOrder } from './purchase-order-pdf.js';
import {
  renderGenericDocument,
  type GenericDocLine,
  type GenericKV,
  type GenericLineCol,
  type GenericSection,
  type GenericTotalRow,
} from './generic-doc-pdf.js';

const require = createRequire(import.meta.url);

const SUMESH_PVT_GSTIN = '24ABACS2821F1ZT';

const TITLES: Record<string, string> = {
  TI: 'TAX INVOICE',
  PI: 'PROFORMA INVOICE',
  QTN: 'QUOTATION',
  PO: 'PURCHASE ORDER',
  DC: 'DELIVERY CHALLAN',
  CN: 'CREDIT NOTE',
  DN: 'DEBIT NOTE',
  RDC: 'RETURNABLE CHALLAN',
};

const HEADER_META_KEYS = new Set([
  'kind', 'refNo', 'refDate', 'dueDate', 'validUntil', 'siteId', 'warehouseId', 'toWarehouseId', 'machineId',
  'deliveryDate', 'visitDate', 'sampleDate', 'calibratedOn', 'installedOn', 'commissionedOn', 'startDate', 'endDate',
  'dispatchDate', 'returnDate', 'plannedStart', 'periodFrom', 'periodTo', 'expectedReturn', 'expectedClose', 'nextFollowUp',
  'engineerId', 'assignedToId', 'supervisorId', 'inspector', 'countedBy', 'technician', 'paidBy', 'receivedBy',
  'paymentTerms', 'advancePct', 'deliveryWeeks', 'warranty', 'warrantyMonths', 'billing', 'billingDay',
  'vehicleNo', 'transporter', 'lrNo', 'transportRef', 'source', 'priority', 'mode', 'amount', 'tdsAmount', 'tdsSection',
  'reverseCharge', 'contactName', 'phone', 'email', 'companyName', 'city', 'gstin', 'transformerRef', 'modelName',
  'kindAttn', 'partyText', 'department', 'process', 'vendorIds', 'certificate', 'result', 'release', 'submissionStatus',
]);

type CompanyBrief = {
  legalName: string;
  gstin: string;
  pan: string;
  cin?: string | null;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  pincode: string;
  stateName: string;
  phone: string | null;
  email: string | null;
  bankName?: string | null;
  bankAccountNo?: string | null;
  bankIfsc?: string | null;
  bankBranch?: string | null;
  einvoiceApplicable?: boolean;
  letterheadFooter?: string | null;
};

function letterheadAddress(c: CompanyBrief): string[] {
  return [
    [c.addressLine1, c.addressLine2].filter(Boolean).join(', '),
    `${c.city}-${c.pincode}, ${c.stateName}`,
    c.phone ? `Ph.: ${c.phone}` : '',
    c.email ? `E-mail: ${c.email}` : '',
  ].filter(Boolean);
}

const slashDate = (d: Date | string | null | undefined) => (d ? formatDate(d).replace(/-/g, '/') : '');

/**
 * Unified PDF print service for every document type in the ERP.
 * All documents share the Sumesh letterhead header and page/signature footer
 * established on the Returnable Challan and Purchase Order layouts.
 */
@Injectable()
export class DocPdfService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async render(ctx: Ctx, type: string, id: string): Promise<{ buffer: Buffer; fileName: string }> {
    const doc = await this.prisma.doc.findFirst({
      where: { id, companyId: ctx.companyId, docType: type },
      include: {
        lines: {
          orderBy: { lineNo: 'asc' },
          include: {
            machine: {
              select: {
                serialNumber: true,
                equipmentCode: true,
                productId: true,
                product: { select: { productCode: true, hsnCode: true, uom: true } },
              },
            },
            item: { select: { productCode: true, hsnCode: true, uom: true } },
          },
        },
        company: true,
        machine: { select: { serialNumber: true, equipmentCode: true, name: true, model: true } },
        customer: { select: { customerCode: true, companyName: true, phone: true, gstin: true } },
        vendor: { select: { vendorCode: true, companyName: true, contactPerson: true, phone: true, gstin: true } },
        site: { select: { name: true, address: true, city: true, state: true, pincode: true, contactName: true, contactPhone: true } },
      },
    });
    if (!doc) throw notFound('Document');

    let result: { buffer: Buffer; fileName: string };
    if (type === 'PO') {
      result = await this.purchaseOrder(doc);
    } else if (type === 'RDC') {
      result = await this.returnableChallan(doc);
    } else {
      result = await this.genericDocument(doc, type);
    }

    await this.audit.log({
      actorId: ctx.user.id,
      module: DOC_TYPES[type]!.module,
      action: 'PRINT',
      entityType: `Doc:${type}`,
      entityId: id,
    });
    return result;
  }

  private async genericDocument(
    doc: {
      id: string;
      docNo: string;
      revision: number;
      docDate: Date;
      status: string;
      stage: string | null;
      kind: string | null;
      partyName: string | null;
      partyGstin: string | null;
      billingAddress: string | null;
      shippingAddress: string | null;
      placeOfSupply: string | null;
      isInterState: boolean;
      reverseCharge: boolean;
      refNo: string | null;
      refDate: Date | null;
      dueDate: Date | null;
      validUntil: Date | null;
      subject: string | null;
      terms: string | null;
      notes: string | null;
      warehouseId: string | null;
      toWarehouseId: string | null;
      createdById: string | null;
      approvedById: string | null;
      subtotal: { toString(): string };
      discountTotal: { toString(): string };
      taxableTotal: { toString(): string };
      cgstTotal: { toString(): string };
      sgstTotal: { toString(): string };
      igstTotal: { toString(): string };
      roundOff: { toString(): string };
      grandTotal: { toString(): string };
      adjustedTotal: { toString(): string };
      balanceDue: { toString(): string };
      tdsAmount: { toString(): string };
      irn: string | null;
      irnAckNo: string | null;
      irnAckDate: Date | null;
      signedQr: string | null;
      ewbNo: string | null;
      data: unknown;
      company: CompanyBrief;
      machine: { serialNumber: string | null; equipmentCode: string; name: string; model: string | null } | null;
      customer: { customerCode: string; companyName: string; phone: string | null; gstin: string | null } | null;
      vendor: { vendorCode: string; companyName: string; contactPerson: string | null; phone: string | null; gstin: string | null } | null;
      site: {
        name: string;
        address: string | null;
        city: string | null;
        state: string | null;
        pincode: string | null;
        contactName: string | null;
        contactPhone: string | null;
      } | null;
      lines: {
        lineNo: number;
        description: string;
        hsn: string | null;
        uom: string | null;
        qty: { toString(): string };
        rate: { toString(): string };
        discountPct: { toString(): string };
        taxRatePct: { toString(): string };
        taxable: { toString(): string };
        serialNo: string | null;
        data: unknown;
        item: { productCode: string; hsnCode: string | null; uom: string } | null;
        machine: {
          serialNumber: string | null;
          equipmentCode: string;
          product: { productCode: string; hsnCode: string | null; uom: string } | null;
        } | null;
      }[];
    },
    type: string,
  ): Promise<{ buffer: Buffer; fileName: string }> {
    const form = DOC_FORMS[type]!;
    const def = DOC_TYPES[type]!;
    const c = doc.company;
    const no = doc.revision ? `${doc.docNo}-R${doc.revision}` : doc.docNo;
    const data = (doc.data as Record<string, unknown>) ?? {};
    const str = (key: string) => (data[key] === null || data[key] === undefined ? '' : String(data[key]).trim());

    // Collect user IDs & warehouse IDs to display human-readable names
    const userIds = new Set<string>();
    if (doc.createdById) userIds.add(doc.createdById);
    if (doc.approvedById) userIds.add(doc.approvedById);
    for (const f of form.fields) {
      if (f.kind === 'user' && data[f.key]) userIds.add(String(data[f.key]));
    }
    const warehouseIds = [doc.warehouseId, doc.toWarehouseId].filter((w): w is string => Boolean(w));

    const [users, warehouses] = await Promise.all([
      userIds.size
        ? this.prisma.user.findMany({ where: { id: { in: [...userIds] } }, select: { id: true, firstName: true, lastName: true } })
        : [],
      warehouseIds.length
        ? this.prisma.warehouse.findMany({ where: { id: { in: warehouseIds } }, select: { id: true, name: true, code: true } })
        : [],
    ]);
    const userMap = new Map(users.map((u) => [u.id, [u.firstName, u.lastName].filter(Boolean).join(' ')]));
    const whMap = new Map(warehouses.map((w) => [w.id, `${w.name} (${w.code})`]));

    let qrPng: Buffer | null = null;
    if (doc.signedQr) {
      try {
        const QR = require('qrcode') as { toBuffer: (t: string, o: object) => Promise<Buffer> };
        qrPng = await QR.toBuffer(doc.signedQr, { margin: 0, width: 160 });
      } catch {
        qrPng = null;
      }
    }

    const headerMeta: GenericKV[] = [
      { label: `${def.label} No.`, value: no, bold: true },
      { label: `${def.label} Date`, value: slashDate(doc.docDate) },
    ];
    if (doc.stage) headerMeta.push({ label: 'Stage', value: doc.stage });
    if (doc.placeOfSupply && form.tax) {
      headerMeta.push({ label: 'Place of Supply', value: `${GST_STATES[doc.placeOfSupply] ?? ''} (${doc.placeOfSupply})`.trim() });
    }

    const extraMeta: GenericKV[] = [];
    const sections: GenericSection[] = [];
    let machineShown = false;

    for (const f of form.fields) {
      if (['notes', 'terms', 'subject'].includes(f.key)) continue;
      const v = f.col ? (doc as unknown as Record<string, unknown>)[f.col] : data[f.key];
      if (v === null || v === undefined || v === '') continue;

      if (f.kind === 'textarea') {
        const txt = String(v).trim();
        if (txt) sections.push({ label: f.label, text: txt });
        continue;
      }

      let formatted = '';
      if (f.kind === 'machine') {
        machineShown = true;
        formatted = doc.machine ? [doc.machine.serialNumber, doc.machine.equipmentCode].filter(Boolean).join(' · ') : '';
      } else if (f.kind === 'site') {
        formatted = doc.site?.name ?? '';
      } else if (f.kind === 'warehouse') {
        formatted = whMap.get(String(v)) ?? '';
      } else if (f.kind === 'user') {
        formatted = userMap.get(String(v)) ?? '';
      } else if (v instanceof Date) {
        formatted = slashDate(v);
      } else if (f.kind === 'date') {
        formatted = slashDate(String(v));
      } else if (f.kind === 'select') {
        formatted = f.options?.find((o) => o.value === v)?.label ?? String(v);
      } else if (f.kind === 'checkbox') {
        formatted = v ? 'Yes' : 'No';
      } else if (f.kind === 'money') {
        formatted = `₹${formatIndianNumber(String(v))}`;
      } else {
        formatted = String(v).trim();
      }

      if (!formatted) continue;
      const target =
        form.party === 'none'
          ? headerMeta
          : HEADER_META_KEYS.has(f.key) && headerMeta.length < 10
            ? headerMeta
            : extraMeta;
      target.push({ label: f.label, value: formatted });
    }

    if (doc.machine && !machineShown) {
      const mLabel = [doc.machine.serialNumber, doc.machine.equipmentCode].filter(Boolean).join(' · ');
      if (mLabel) headerMeta.push({ label: 'Machine', value: mLabel });
    }

    // Extra line columns for non-tax documents with lineFields
    const isJournal = type === 'JV';
    const extraLineCols: GenericLineCol[] = !form.tax && !isJournal && form.lineFields
      ? form.lineFields.map((lf) => ({
          key: lf.key,
          label: lf.label,
          align: lf.kind === 'number' || lf.kind === 'money' ? 'right' : 'left',
        }))
      : [];

    const lines: GenericDocLine[] = doc.lines.map((l, i) => {
      const lData = (l.data as Record<string, unknown>) ?? {};
      const serial = l.machine?.serialNumber ?? l.serialNo;
      const extra: Record<string, string> = {};
      const inlineNotes: string[] = [];

      if (form.lineFields) {
        for (const lf of form.lineFields) {
          const raw = lData[lf.key];
          if (raw === null || raw === undefined || raw === '') continue;
          let val: string;
          if (lf.kind === 'select') val = lf.options?.find((o) => o.value === raw)?.label ?? String(raw);
          else if (lf.kind === 'date') val = slashDate(String(raw));
          else if (lf.kind === 'money') val = formatIndianNumber(String(raw), 2);
          else if (lf.kind === 'number') val = formatIndianNumber(String(raw), 2);
          else val = String(raw);
          extra[lf.key] = val;
          if (form.tax) inlineNotes.push(`${lf.label}: ${val}`);
        }
      }

      const details = [
        l.description,
        serial && !l.description.toUpperCase().includes(serial.toUpperCase()) ? `Sr. No.: ${serial}` : null,
        inlineNotes.length ? inlineNotes.join(' · ') : null,
      ]
        .filter(Boolean)
        .join('\n');

      const gst = Number(l.taxRatePct.toString());
      const disc = Number(l.discountPct.toString());
      return {
        no: i + 1,
        itemCode: String(lData.itemCode ?? '').trim() || l.item?.productCode || l.machine?.product?.productCode || l.machine?.equipmentCode || '',
        details,
        hsn: l.hsn ?? l.item?.hsnCode ?? l.machine?.product?.hsnCode ?? '',
        uom: challanUom(l.uom ?? l.item?.uom ?? l.machine?.product?.uom),
        qty: formatIndianNumber(l.qty.toString(), 2),
        qtyValue: Number(l.qty.toString()),
        rate: formatIndianNumber(l.rate.toString(), 2),
        discountPct: disc ? String(Number(disc.toFixed(2))) : '',
        gstPct: gst ? String(Number(gst.toFixed(2))) : '',
        amount: formatIndianNumber(l.taxable.toString(), 2),
        extra,
      };
    });

    const totalQtyNum = lines.reduce((sum, l) => sum + l.qtyValue, 0);
    const totalQty = lines.length > 0 ? formatIndianNumber(String(totalQtyNum), 2) : '';

    const totals: GenericTotalRow[] = [];
    if (form.tax || Number(doc.grandTotal.toString()) !== 0) {
      if (form.tax) {
        if (Number(doc.discountTotal.toString()) !== 0) {
          totals.push({ label: 'Basic Amount', amount: `₹${formatIndianNumber(doc.subtotal.toString(), 2)}` });
          totals.push({ label: 'Discount', amount: `-₹${formatIndianNumber(doc.discountTotal.toString(), 2)}` });
        }
        totals.push({ label: 'Taxable Value', amount: `₹${formatIndianNumber(doc.taxableTotal.toString(), 2)}` });
        if (doc.isInterState) {
          totals.push({ label: 'IGST', amount: `₹${formatIndianNumber(doc.igstTotal.toString(), 2)}` });
        } else {
          totals.push({ label: 'CGST', amount: `₹${formatIndianNumber(doc.cgstTotal.toString(), 2)}` });
          totals.push({ label: 'SGST', amount: `₹${formatIndianNumber(doc.sgstTotal.toString(), 2)}` });
        }
        if (Number(doc.roundOff.toString()) !== 0) {
          totals.push({ label: 'Round Off', amount: `₹${formatIndianNumber(doc.roundOff.toString(), 2)}` });
        }
      }
      totals.push({ label: 'Grand Total', amount: `₹${formatIndianNumber(doc.grandTotal.toString(), 2)}`, bold: true });
    }

    const provisional =
      !finalPrintAllowed({
        einvoiceApplicable: Boolean(c.einvoiceApplicable),
        buyerGstin: doc.partyGstin,
        docType: type,
        irn: doc.irn,
      }) && doc.status !== 'CANCELLED';

    const siteAddr = doc.site
      ? [doc.site.name, doc.site.address, [doc.site.city, doc.site.pincode].filter(Boolean).join(' '), doc.site.state]
          .filter(Boolean)
          .join(', ')
      : '';

    const partyName = doc.partyName ?? (form.party === 'vendor' ? doc.vendor?.companyName : doc.customer?.companyName) ?? '';
    const partyPhone = str('buyerPhone') || (form.party === 'vendor' ? doc.vendor?.phone : doc.customer?.phone) || doc.site?.contactPhone || '';
    const partyCode = form.party === 'vendor' ? doc.vendor?.vendorCode ?? '' : doc.customer?.customerCode ?? '';
    const kindAttn = str('kindAttn') || (form.party === 'vendor' ? doc.vendor?.contactPerson : doc.site?.contactName) || '';

    const bankText =
      c.bankAccountNo && ['TI', 'PI', 'QTN', 'SQ', 'RQ', 'RA', 'AMC', 'SO'].includes(type)
        ? `Bank Details : ${c.bankName ?? ''} · A/c No. ${c.bankAccountNo} · IFSC ${c.bankIfsc ?? ''}${c.bankBranch ? ` · Branch: ${c.bankBranch}` : ''}`
        : '';

    const creatorName = doc.createdById ? userMap.get(doc.createdById) ?? '' : '';
    const approverName = doc.approvedById && ['APPROVED', 'CLOSED'].includes(doc.status) ? userMap.get(doc.approvedById) ?? '' : '';

    const buffer = await renderGenericDocument({
      docType: type,
      title: TITLES[type] ?? def.label.toUpperCase(),
      docLabel: def.label,
      docNo: no,
      docDateSlash: slashDate(doc.docDate),
      docDateDash: formatDate(doc.docDate),
      notice: provisional ? 'IRN NOT YET GENERATED — NOT VALID AS A FINAL TAX INVOICE' : null,
      companyName: c.legalName,
      companyGstin: c.gstin,
      companyPan: c.pan,
      companyCin: c.cin,
      useLetterheadImage: c.gstin === SUMESH_PVT_GSTIN,
      letterheadAddress: letterheadAddress(c),
      letterheadFooter: c.letterheadFooter,
      partyKind: form.party,
      partyCode,
      partyName,
      partyAddress: doc.billingAddress ?? '',
      partyPhone,
      partyGstin: doc.partyGstin ?? (form.party === 'vendor' ? doc.vendor?.gstin : doc.customer?.gstin) ?? '',
      kindAttn,
      consigneeName: str('consigneeName') || (doc.site?.name ?? ''),
      consigneeAddress: str('consigneeAddress') || doc.shippingAddress || siteAddr,
      headerMeta,
      extraMeta,
      subject: doc.subject ?? '',
      isTax: form.tax,
      isJournal,
      lines,
      extraLineCols,
      totalQty,
      totals,
      grandTotal: doc.grandTotal.toString(),
      reverseCharge: doc.reverseCharge,
      adjustedTotal: doc.adjustedTotal.toString(),
      balanceDue: doc.balanceDue.toString(),
      tdsAmount: doc.tdsAmount.toString(),
      sections,
      terms: doc.terms ?? '',
      notes: doc.notes ?? '',
      bankText,
      irn: doc.irn
        ? {
            irn: doc.irn,
            ackNo: doc.irnAckNo ?? '',
            ackDate: doc.irnAckDate ? formatDate(doc.irnAckDate) : '',
            ewbNo: doc.ewbNo ?? '',
            qrPng,
          }
        : null,
      signatureName: c.gstin === SUMESH_PVT_GSTIN ? 'Sumesh Petroleum Pvt. Ltd.' : c.legalName,
      preparedBy: str('preparedBy') || creatorName,
      authorisedBy: str('authorisedBy') || approverName,
      watermark: doc.status === 'DRAFT' || doc.status === 'CANCELLED' ? doc.status : provisional ? 'IRN PENDING' : null,
    });

    const slugParty = partyName ? `_${partyName.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '')}` : '';
    return { buffer, fileName: `${no.replace(/\//g, '-')}${slugParty}.pdf` };
  }

  /** Purchase order in the layout of the company's printed PURCHASE ORDER. */
  private async purchaseOrder(doc: {
    id: string;
    docNo: string;
    revision: number;
    docDate: Date;
    status: string;
    terms: string | null;
    notes: string | null;
    createdById: string | null;
    approvedById: string | null;
    partyName: string | null;
    partyGstin: string | null;
    billingAddress: string | null;
    vendorId: string | null;
    refNo: string | null;
    refDate: Date | null;
    dueDate: Date | null;
    subtotal: { toString(): string };
    discountTotal: { toString(): string };
    taxableTotal: { toString(): string };
    cgstTotal: { toString(): string };
    sgstTotal: { toString(): string };
    igstTotal: { toString(): string };
    roundOff: { toString(): string };
    grandTotal: { toString(): string };
    isInterState: boolean;
    data: unknown;
    company: CompanyBrief;
  }): Promise<{ buffer: Buffer; fileName: string }> {
    const data = (doc.data as Record<string, unknown>) ?? {};
    const str = (key: string) => (data[key] === null || data[key] === undefined ? '' : String(data[key]).trim());
    const no = doc.revision ? `${doc.docNo}-R${doc.revision}` : doc.docNo;
    const [vendor, creator, approver, lines] = await Promise.all([
      doc.vendorId ? this.prisma.vendor.findUnique({ where: { id: doc.vendorId }, select: { vendorCode: true, companyName: true, contactPerson: true, gstin: true } }) : null,
      doc.createdById ? this.prisma.user.findUnique({ where: { id: doc.createdById }, select: { firstName: true } }) : null,
      doc.approvedById ? this.prisma.user.findUnique({ where: { id: doc.approvedById }, select: { firstName: true } }) : null,
      this.prisma.docLine.findMany({ where: { docId: doc.id }, orderBy: { lineNo: 'asc' }, include: { item: { select: { hsnCode: true, uom: true } } } }),
    ]);
    const c = doc.company;
    const vendorName = doc.partyName ?? vendor?.companyName ?? '';
    const gstRates = [...new Set(lines.map((l) => Number(l.taxRatePct.toString())).filter((r) => r > 0))];
    const rateLabel = (share: number) => (gstRates.length === 1 ? `(${(gstRates[0]! * share).toFixed(2)}%)` : '');
    const totals = [
      { label: 'Basic Amount', amount: poNumber(doc.subtotal.toString(), 2, false) },
      ...(Number(doc.discountTotal.toString()) !== 0 ? [{ label: 'Discount', amount: poNumber(doc.discountTotal.toString(), 2, false) }] : []),
      { label: 'Sub Total', amount: poNumber(doc.taxableTotal.toString(), 2, false) },
    ];
    if (doc.isInterState) totals.push({ label: `IGST${rateLabel(1)}`, amount: poNumber(doc.igstTotal.toString(), 2, false) });
    else {
      totals.push({ label: `CGST${rateLabel(0.5)}`, amount: poNumber(doc.cgstTotal.toString(), 2, false) });
      totals.push({ label: `SGST${rateLabel(0.5)}`, amount: poNumber(doc.sgstTotal.toString(), 2, false) });
    }
    if (Number(doc.roundOff.toString()) !== 0) totals.push({ label: 'Round Off', amount: poNumber(doc.roundOff.toString(), 2, false) });
    totals.push({ label: 'Grand Total', amount: poNumber(doc.grandTotal.toString(), 2, false) });

    const structured = [
      { label: 'GST', value: str('gstTerms') },
      { label: 'Delivery', value: str('deliveryTerms') },
      { label: 'Payment', value: str('paymentTerms') },
      { label: 'Others', value: str('otherTerms') },
    ];
    const hasStructured = structured.some((t) => t.value);
    const termsText = (doc.terms ?? '').trim();
    const qtyTotal = lines.reduce((sum, l) => sum + Number(l.qty.toString()), 0);
    const buffer = await renderPurchaseOrder({
      companyName: c.legalName,
      companyGstin: c.gstin,
      companyPan: c.pan,
      useLetterheadImage: c.gstin === SUMESH_PVT_GSTIN,
      letterheadAddress: letterheadAddress(c),
      poNo: no,
      poDate: slashDate(doc.docDate),
      poDateFooter: formatDate(doc.docDate),
      vendorCode: vendor?.vendorCode ?? '',
      vendorGstin: doc.partyGstin ?? vendor?.gstin ?? '',
      vendorName,
      vendorAddress: doc.billingAddress ?? '',
      kindAttn: str('kindAttn') || vendor?.contactPerson || '',
      reference: str('reference'),
      quotationNo: doc.refNo ?? '',
      quotationDate: slashDate(doc.refDate),
      deliveryDate: doc.dueDate ? formatDate(doc.dueDate) : '',
      lines: lines.map((l, i) => {
        const gst = Number(l.taxRatePct.toString());
        return {
          no: i + 1,
          details: l.description,
          hsn: l.hsn ?? l.item?.hsnCode ?? '',
          gst: gst ? String(Number(gst.toFixed(2))) : '',
          uom: challanUom(l.uom ?? l.item?.uom),
          qty: poNumber(l.qty.toString(), 3),
          rate: poNumber(l.rate.toString(), 3),
          amount: poNumber(l.taxable.toString(), 2, false),
          qtyValue: Number(l.qty.toString()),
        };
      }),
      totalQty: poNumber(String(qtyTotal), 3),
      totals,
      grandTotal: doc.grandTotal.toString(),
      terms: hasStructured || !termsText ? structured : [],
      otherTerms: [hasStructured || !termsText ? '' : termsText, doc.notes ?? ''].map((s) => s.trim()).filter(Boolean).join('\n'),
      signatureName: c.gstin === SUMESH_PVT_GSTIN ? 'Sumesh Petroleum' : c.legalName,
      preparedBy: str('preparedBy') || creator?.firstName || '',
      authorisedBy: str('authorisedBy') || (['APPROVED', 'CLOSED'].includes(doc.status) ? approver?.firstName ?? '' : ''),
      watermark: doc.status === 'CANCELLED' ? doc.status : null,
    });
    return { buffer, fileName: `${no.replace(/\//g, '-')}_${vendorName.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '')}.pdf` };
  }

  /** Returnable challan in the layout of the company's printed RETURNABLE CHALLAN. */
  private async returnableChallan(doc: {
    id: string;
    docNo: string;
    revision: number;
    docDate: Date;
    status: string;
    notes: string | null;
    createdById: string | null;
    partyName: string | null;
    partyGstin: string | null;
    billingAddress: string | null;
    shippingAddress: string | null;
    customerId: string | null;
    siteId: string | null;
    data: unknown;
    company: CompanyBrief;
    lines: {
      lineNo: number;
      description: string;
      hsn: string | null;
      uom: string | null;
      qty: { toString(): string };
      serialNo: string | null;
      data: unknown;
      item: { productCode: string; hsnCode: string | null; uom: string } | null;
      machine: {
        serialNumber: string | null;
        equipmentCode: string;
        productId: string | null;
        product: { productCode: string; hsnCode: string | null; uom: string } | null;
      } | null;
    }[];
  }): Promise<{ buffer: Buffer; fileName: string }> {
    const data = (doc.data as Record<string, unknown>) ?? {};
    const str = (key: string) => (data[key] === null || data[key] === undefined ? '' : String(data[key]).trim());
    const no = doc.revision ? `${doc.docNo}-R${doc.revision}` : doc.docNo;
    const [customer, site, creator] = await Promise.all([
      doc.customerId ? this.prisma.customer.findUnique({ where: { id: doc.customerId }, select: { phone: true, companyName: true } }) : null,
      doc.siteId ? this.prisma.customerSite.findUnique({ where: { id: doc.siteId }, select: { contactPhone: true } }) : null,
      doc.createdById ? this.prisma.user.findUnique({ where: { id: doc.createdById }, select: { firstName: true, lastName: true } }) : null,
    ]);
    const c = doc.company;
    const buyerName = doc.partyName ?? customer?.companyName ?? '';
    const lrDate = str('lrDate') ? challanDate(str('lrDate')) : '';
    const signatureName = c.gstin === SUMESH_PVT_GSTIN ? 'Sumesh Petroleum Pvt. Ltd.' : c.legalName;
    const buffer = await renderReturnableChallan({
      title: 'RETURNABLE CHALLAN',
      companyName: c.legalName,
      companyGstin: c.gstin,
      companyPan: c.pan,
      useLetterheadImage: c.gstin === SUMESH_PVT_GSTIN,
      letterheadAddress: letterheadAddress(c),
      challanNo: no,
      challanDate: challanDate(doc.docDate),
      buyerName,
      buyerAddress: doc.billingAddress ?? '',
      buyerPhone: str('buyerPhone') || customer?.phone || site?.contactPhone || '',
      buyerGstin: doc.partyGstin ?? '',
      kindAttn: str('kindAttn'),
      consigneeName: str('consigneeName') || buyerName,
      consigneeAddress: str('consigneeAddress') || doc.shippingAddress || doc.billingAddress || '',
      lines: doc.lines.map((l, i) => {
        const serial = l.machine?.serialNumber ?? l.serialNo;
        const details = [l.description, serial && !l.description.toUpperCase().includes(serial.toUpperCase()) ? `SR NO : ${serial}` : null].filter(Boolean).join('\n');
        return {
          no: i + 1,
          itemCode: String(((l.data as Record<string, unknown>) ?? {}).itemCode ?? '').trim() || l.item?.productCode || l.machine?.product?.productCode || l.machine?.equipmentCode || '',
          details,
          hsn: l.hsn ?? l.item?.hsnCode ?? l.machine?.product?.hsnCode ?? '',
          uom: challanUom(l.uom ?? l.item?.uom ?? l.machine?.product?.uom),
          qty: challanQty(l.qty.toString()),
        };
      }),
      extraRemark: doc.notes && doc.notes.trim() !== RETURNABLE_CHALLAN_REMARK ? doc.notes : '',
      operatorName: str('operatorName'),
      driverDetails: str('driverDetails'),
      signatureName,
      transporter: str('transporter'),
      vehicleNo: str('vehicleNo'),
      lrNoDate: [str('lrNo'), lrDate].filter(Boolean).join('  '),
      preparedBy: str('preparedBy') || (creator ? creator.firstName.toLowerCase() : ''),
      receivedBy: str('receivedBy'),
      watermark: doc.status === 'CANCELLED' ? doc.status : null,
    });
    return { buffer, fileName: `${no.replace(/\//g, '-')}_${buyerName.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '')}.pdf` };
  }
}
