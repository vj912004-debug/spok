import { Injectable } from '@nestjs/common';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { DOC_FORMS, DOC_TYPES, amountInWords, formatDate, formatIndianNumber, GST_STATES, finalPrintAllowed } from '@sumesh/domain';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import type { Ctx } from './company-context.js';
import { notFound } from './business-error.js';

const require = createRequire(import.meta.url);
const PDFDocument = require('pdfkit') as typeof import('pdfkit');
const FONTS = join(import.meta.dirname, '..', '..', 'assets', 'fonts');
// Inter (SIL OFL 1.1), latin + latin-ext merged so ₹ and basic Latin share one font.
const F = { r: join(FONTS, 'Inter-400.ttf'), m: join(FONTS, 'Inter-600.ttf'), b: join(FONTS, 'Inter-700.ttf') };

const TITLES: Record<string, string> = { TI: 'TAX INVOICE', PI: 'PROFORMA INVOICE', QTN: 'QUOTATION', PO: 'PURCHASE ORDER', DC: 'DELIVERY CHALLAN', CN: 'CREDIT NOTE', DN: 'DEBIT NOTE', RDC: 'RETURNABLE DELIVERY CHALLAN' };

/**
 * One letterhead PDF for every document type: company (GSTIN) header, party,
 * header fields from the form definition, item grid with GST, totals, amount
 * in words, terms, IRN/QR block for e-invoices, signature. A draft is
 * watermarked; a tax invoice of an e-invoice company prints "IRN pending"
 * until the IRN exists.
 */
@Injectable()
export class DocPdfService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async render(ctx: Ctx, type: string, id: string): Promise<{ buffer: Buffer; fileName: string }> {
    const doc = await this.prisma.doc.findFirst({
      where: { id, companyId: ctx.companyId, docType: type },
      include: { lines: { orderBy: { lineNo: 'asc' }, include: { machine: { select: { serialNumber: true } } } }, company: true, machine: true },
    });
    if (!doc) throw notFound('Document');
    const form = DOC_FORMS[type]!;
    const c = doc.company;
    const no = doc.revision ? `${doc.docNo}-R${doc.revision}` : doc.docNo;
    const data = (doc.data as Record<string, unknown>) ?? {};
    let qrPng: Buffer | null = null;
    if (doc.signedQr) {
      try {
        const QR = require('qrcode') as { toBuffer: (t: string, o: object) => Promise<Buffer> };
        qrPng = await QR.toBuffer(doc.signedQr, { margin: 0, width: 160 });
      } catch { qrPng = null; }
    }

    const buffer = await new Promise<Buffer>((resolve, reject) => {
      const pdf = new PDFDocument({ size: 'A4', margin: 36, info: { Title: `${DOC_TYPES[type]!.label} ${no}`, Author: c.legalName } });
      const chunks: Buffer[] = [];
      pdf.on('data', (b: Buffer) => chunks.push(b));
      pdf.on('end', () => resolve(Buffer.concat(chunks)));
      pdf.on('error', reject);
      pdf.registerFont('r', F.r); pdf.registerFont('m', F.m); pdf.registerFont('b', F.b);
      const W = pdf.page.width - 72;
      const ink = '#1a2332', muted = '#5b677a', line = '#c9d2de', brand = '#123a6d';

      // letterhead
      pdf.font('b').fontSize(16).fillColor(brand).text(c.legalName, 36, 36);
      pdf.font('r').fontSize(8.5).fillColor(muted)
        .text([c.addressLine1, c.addressLine2, `${c.city} ${c.pincode}`, c.stateName].filter(Boolean).join(', '))
        .text(`GSTIN ${c.gstin} · PAN ${c.pan}${c.phone ? ` · ${c.phone}` : ''}${c.email ? ` · ${c.email}` : ''}`);
      pdf.moveTo(36, pdf.y + 4).lineTo(36 + W, pdf.y + 4).strokeColor(brand).lineWidth(1.2).stroke();
      pdf.moveDown(0.8);
      pdf.font('b').fontSize(12).fillColor(ink).text(TITLES[type] ?? DOC_TYPES[type]!.label.toUpperCase(), { align: 'center' });
      const provisional = !finalPrintAllowed({ einvoiceApplicable: c.einvoiceApplicable, buyerGstin: doc.partyGstin, docType: type, irn: doc.irn }) && doc.status !== 'CANCELLED';
      if (provisional) {
        pdf.font('m').fontSize(8).fillColor('#d4523f').text('IRN NOT YET GENERATED — NOT VALID AS A FINAL TAX INVOICE', { align: 'center' });
      }
      pdf.moveDown(0.5);

      // party + document box
      const top = pdf.y;
      const half = W / 2 - 6;
      pdf.font('m').fontSize(8).fillColor(muted).text(form.party === 'vendor' ? 'Vendor' : 'Bill to', 36, top);
      pdf.font('b').fontSize(10).fillColor(ink).text(doc.partyName ?? '—', 36, pdf.y, { width: half });
      pdf.font('r').fontSize(8.5).fillColor(ink).text(doc.billingAddress ?? '', { width: half });
      if (doc.partyGstin) pdf.text(`GSTIN ${doc.partyGstin}`, { width: half });
      if (doc.shippingAddress && doc.shippingAddress !== doc.billingAddress) {
        pdf.font('m').fontSize(8).fillColor(muted).text('Ship to / site', { width: half });
        pdf.font('r').fontSize(8.5).fillColor(ink).text(doc.shippingAddress, { width: half });
      }
      const leftEnd = pdf.y;
      const kv: [string, string][] = [['No.', no], ['Date', formatDate(doc.docDate)]];
      if (doc.placeOfSupply && form.tax) kv.push(['Place of supply', `${GST_STATES[doc.placeOfSupply] ?? ''} (${doc.placeOfSupply})`]);
      for (const f of form.fields) {
        if (['notes', 'terms', 'techSpec', 'subject'].includes(f.key) || f.kind === 'textarea') continue;
        const v = f.col ? (doc as unknown as Record<string, unknown>)[f.col] : data[f.key];
        if (v === null || v === undefined || v === '' || f.kind === 'site' || f.kind === 'warehouse' || f.kind === 'user') continue;
        let s: string;
        if (f.kind === 'machine') s = doc.machine?.serialNumber ?? '';
        else if (v instanceof Date) s = formatDate(v);
        else if (f.kind === 'date') s = formatDate(String(v));
        else if (f.kind === 'select') s = f.options?.find((o) => o.value === v)?.label ?? String(v);
        else if (f.kind === 'checkbox') s = v ? 'Yes' : 'No';
        else if (f.kind === 'money') s = `₹${formatIndianNumber(String(v))}`;
        else s = String(v);
        if (s) kv.push([f.label, s]);
      }
      let y = top;
      for (const [k, v] of kv.slice(0, 14)) {
        pdf.font('m').fontSize(8).fillColor(muted).text(k, 36 + half + 12, y, { width: 95 });
        pdf.font('r').fontSize(8.5).fillColor(ink).text(v, 36 + half + 110, y, { width: half - 98 });
        y = Math.max(pdf.y, y + 11);
      }
      pdf.y = Math.max(leftEnd, y) + 8;
      if (doc.subject) { pdf.font('m').fontSize(9).fillColor(ink).text(`Subject: ${doc.subject}`, 36, pdf.y, { width: W }); pdf.moveDown(0.4); }

      // lines
      if (doc.lines.length) {
        const cols = form.tax
          ? [['#', 18], ['Description', 196], ['HSN', 46], ['Qty', 44], ['Rate', 64], ['Disc%', 34], ['GST%', 32], ['Amount', 89]] as const
          : [['#', 18], ['Description', 300], ['Qty', 60], ['UOM', 50], ['Remarks', 95]] as const;
        const drawHead = () => {
          let x = 36;
          pdf.rect(36, pdf.y, W, 16).fill('#eef2f7');
          const hy = pdf.y + 4;
          pdf.font('m').fontSize(8).fillColor(ink);
          for (const [h, w] of cols) { pdf.text(h, x + 2, hy, { width: w - 4, align: ['Qty', 'Rate', 'Amount', 'Disc%', 'GST%'].includes(h) ? 'right' : 'left' }); x += w; }
          pdf.y = hy + 14;
        };
        drawHead();
        for (const l of doc.lines) {
          if (pdf.y > pdf.page.height - 160) { pdf.addPage(); drawHead(); }
          const ly = pdf.y + 2;
          let x = 36;
          const desc = [l.description, l.machine?.serialNumber ? `Sr. ${l.machine.serialNumber}` : l.serialNo ? `Sr. ${l.serialNo}` : null].filter(Boolean).join('\n');
          const vals = form.tax
            ? [String(l.lineNo), desc, l.hsn ?? '', `${formatIndianNumber(l.qty.toString(), 2)} ${l.uom ?? ''}`, formatIndianNumber(l.rate.toString()), l.discountPct.toString() === '0' ? '' : l.discountPct.toString(), l.taxRatePct.toString(), formatIndianNumber(l.taxable.toString())]
            : [String(l.lineNo), desc, formatIndianNumber(l.qty.toString(), 2), l.uom ?? '', String(((l.data as Record<string, unknown>) ?? {}).reason ?? ((l.data as Record<string, unknown>) ?? {}).result ?? '')];
          let maxY = ly;
          pdf.font('r').fontSize(8.5).fillColor(ink);
          cols.forEach(([h, w], i) => {
            pdf.text(vals[i] ?? '', x + 2, ly, { width: w - 4, align: ['Qty', 'Rate', 'Amount', 'Disc%', 'GST%'].includes(h) ? 'right' : 'left' });
            maxY = Math.max(maxY, pdf.y);
            x += w;
          });
          pdf.y = maxY + 3;
          pdf.moveTo(36, pdf.y).lineTo(36 + W, pdf.y).strokeColor(line).lineWidth(0.5).stroke();
        }
      }

      // totals
      if (form.tax || doc.grandTotal.toString() !== '0') {
        pdf.moveDown(0.4);
        const rows: [string, string][] = [];
        if (form.tax) {
          rows.push(['Taxable value', doc.taxableTotal.toString()]);
          if (doc.isInterState) rows.push(['IGST', doc.igstTotal.toString()]);
          else { rows.push(['CGST', doc.cgstTotal.toString()]); rows.push(['SGST', doc.sgstTotal.toString()]); }
          if (doc.roundOff.toString() !== '0') rows.push(['Round off', doc.roundOff.toString()]);
        }
        rows.push(['Total', doc.grandTotal.toString()]);
        if (doc.adjustedTotal.toString() !== '0') { rows.push(['Less: advance adjusted', `-${doc.adjustedTotal.toString()}`]); rows.push(['Balance payable', doc.balanceDue.toString()]); }
        for (const [k, v] of rows) {
          const ty = pdf.y;
          const bold = k === 'Total' || k === 'Balance payable';
          pdf.font(bold ? 'b' : 'r').fontSize(bold ? 10 : 8.5).fillColor(ink).text(k, 36 + W - 230, ty, { width: 120 });
          pdf.text(`₹${formatIndianNumber(v)}`, 36 + W - 110, ty, { width: 110, align: 'right' });
          pdf.y = Math.max(pdf.y, ty + 12);
        }
        pdf.font('m').fontSize(8.5).text(amountInWords(doc.grandTotal.toString()), 36, pdf.y + 4, { width: W });
        if (doc.reverseCharge) pdf.font('r').fontSize(8).text('Tax payable on reverse charge: Yes');
      }
      const techSpec = data.techSpec ? String(data.techSpec) : '';
      for (const [label, text] of [['Technical specification', techSpec], ['Terms & conditions', doc.terms ?? ''], ['Remarks', doc.notes ?? '']] as const) {
        if (!text) continue;
        if (pdf.y > pdf.page.height - 140) pdf.addPage();
        pdf.moveDown(0.6).font('m').fontSize(8.5).fillColor(ink).text(label, 36, pdf.y, { width: W });
        pdf.font('r').fontSize(8).fillColor(ink).text(text, { width: W });
      }
      if (doc.irn) {
        pdf.moveDown(0.6).font('m').fontSize(8).text(`IRN ${doc.irn}`, 36, pdf.y, { width: W - 90 });
        pdf.font('r').text(`Ack no. ${doc.irnAckNo ?? ''} · Ack date ${doc.irnAckDate ? formatDate(doc.irnAckDate) : ''}${doc.ewbNo ? ` · E-way bill ${doc.ewbNo}` : ''}`, { width: W - 90 });
        if (qrPng) pdf.image(qrPng, 36 + W - 80, pdf.y - 30, { width: 80 });
      }
      if (c.bankAccountNo && ['TI', 'PI', 'QTN'].includes(type)) {
        pdf.moveDown(0.6).font('r').fontSize(8).text(`Bank: ${c.bankName ?? ''} · A/c ${c.bankAccountNo} · IFSC ${c.bankIfsc ?? ''}${c.bankBranch ? ` · ${c.bankBranch}` : ''}`, 36, pdf.y, { width: W });
      }
      if (pdf.y > pdf.page.height - 110) pdf.addPage();
      const sy = pdf.page.height - 100;
      pdf.font('m').fontSize(9).fillColor(ink).text(`For ${c.legalName}`, 36 + W - 220, sy, { width: 220, align: 'right' });
      pdf.font('r').fontSize(8).fillColor(muted).text('Authorised signatory', 36 + W - 220, sy + 40, { width: 220, align: 'right' });
      if (c.letterheadFooter) pdf.font('r').fontSize(7).fillColor(muted).text(c.letterheadFooter, 36, sy + 56, { width: W, align: 'center' });
      const mark = doc.status === 'DRAFT' || doc.status === 'CANCELLED' ? doc.status : provisional ? 'IRN PENDING' : null;
      if (mark) {
        const range = pdf.bufferedPageRange();
        for (let i = range.start; i < range.start + range.count; i++) {
          pdf.switchToPage(i);
          pdf.save().rotate(-35, { origin: [300, 420] }).font('b').fontSize(mark.length > 9 ? 56 : 80).fillColor(doc.status === 'CANCELLED' ? '#f0745f' : '#b9c2ce').opacity(0.25).text(mark, 60, 380).restore();
        }
      }
      pdf.end();
    });
    await this.audit.log({ actorId: ctx.user.id, module: DOC_TYPES[type]!.module, action: 'PRINT', entityType: `Doc:${type}`, entityId: id });
    return { buffer, fileName: `${no.replace(/\//g, '-')}.pdf` };
  }
}
