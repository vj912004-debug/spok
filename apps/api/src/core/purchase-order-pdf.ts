import { existsSync } from 'node:fs';
import { amountInWords, formatIndianNumber } from '@sumesh/domain';
import { LETTERHEAD_IMAGE, createPrintPdf, registerPrintFonts, wrapPrintText, type PdfDoc } from './pdf-layout.js';



export interface PurchaseOrderLine {
  no: number;
  details: string;
  hsn: string;
  gst: string;
  uom: string;
  qty: string;
  rate: string;
  amount: string;
  qtyValue: number;
}

export interface PurchaseOrderTotal {
  label: string;
  amount: string;
}

export interface PurchaseOrderPrint {
  companyName: string;
  companyGstin: string;
  companyPan: string;
  /** The colour letterhead is the one printed on the returnable challan. */
  useLetterheadImage: boolean;
  letterheadAddress: string[];
  poNo: string;
  poDate: string;
  poDateFooter: string;
  vendorCode: string;
  vendorGstin: string;
  vendorName: string;
  vendorAddress: string;
  kindAttn: string;
  reference: string;
  quotationNo: string;
  quotationDate: string;
  deliveryDate: string;
  lines: PurchaseOrderLine[];
  totalQty: string;
  totals: PurchaseOrderTotal[];
  grandTotal: string;
  terms: { label: string; value: string }[];
  otherTerms: string;
  signatureName: string;
  preparedBy: string;
  authorisedBy: string;
  watermark: string | null;
}

type Pdf = PdfDoc;

// The scanned purchase order is 612 × 841.68 points.
const PAGE_W = 612;
const PAGE_H = 841.68;
const SIZE = 8;
const LINE = 10.1;
const LEFT = 4.3;
const RIGHT = 576;

const TABLE_HEAD_TOP = 263.2;
const TABLE_HEAD_BOTTOM = 300.9;
const ROW_FIRST = 313.9;
const ITEMS_BOTTOM = 676;
const TOTAL_QTY_Y = 678.4;
const TOTALS_TOP = 687.2;
const TOTALS_BOTTOM = 750.4;
const TOTALS_DIVIDER = 336.6;
const WORDS_Y = 763.2;
const FOOTER_RULE = 817.2;

const DETAIL_X = 25.6;
const DETAIL_WIDTH = 218;

function wrap(pdf: Pdf, text: string, width: number, font: 'vr' | 'vb', size = SIZE): string[] {
  return wrapPrintText(pdf, text, width, font, size, true);
}

export function poNumber(value: string, digits: number, grouped = true): string {
  const formatted = formatIndianNumber(value || '0', digits);
  return grouped ? formatted : formatted.replace(/,/g, '');
}

export function poAmountWords(value: string): string {
  return amountInWords(value || '0').replace(/^Rupees /, 'INR ');
}

export function renderPurchaseOrder(p: PurchaseOrderPrint): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    const pdf = createPrintPdf(`PURCHASE ORDER ${p.poNo}`, p.companyName, [PAGE_W, PAGE_H]);
    const chunks: Buffer[] = [];
    pdf.on('data', (b: Buffer) => chunks.push(b));
    pdf.on('end', () => resolve(Buffer.concat(chunks)));
    pdf.on('error', reject);

    registerPrintFonts(pdf);
    pdf.fillColor('#000000').strokeColor('#000000');

    const text = (s: string, x: number, baseline: number, font: 'vr' | 'vb' = 'vr', size = SIZE) => {
      if (!s) return;
      pdf.font(font).fontSize(size).fillColor('#000000').text(s, x, baseline, { baseline: 'alphabetic', lineBreak: false });
    };
    const right = (s: string, edge: number, baseline: number, font: 'vr' | 'vb' = 'vr', size = SIZE) => {
      if (!s) return;
      const width = pdf.font(font).fontSize(size).widthOfString(s);
      text(s, edge - width, baseline, font, size);
    };
    const center = (s: string, mid: number, baseline: number, font: 'vr' | 'vb' = 'vr', size = SIZE) => {
      if (!s) return;
      const width = pdf.font(font).fontSize(size).widthOfString(s);
      text(s, mid - width / 2, baseline, font, size);
    };
    const hline = (y: number, x1 = LEFT, x2 = RIGHT, width = 0.6, color = '#000000') => {
      pdf.lineWidth(width).strokeColor(color).moveTo(x1, y).lineTo(x2, y).stroke();
      pdf.strokeColor('#000000');
    };
    const vline = (x: number, y1: number, y2: number, width = 0.8) => {
      pdf.lineWidth(width).moveTo(x, y1).lineTo(x, y2).stroke();
    };

    const letterhead = () => {
      if (p.useLetterheadImage && existsSync(LETTERHEAD_IMAGE)) {
        // Same colour letterhead and placement as the printed returnable challan.
        pdf.save().rect(15.9, 11.4, 548.1, 97.5).clip();
        pdf.image(LETTERHEAD_IMAGE, 17.3, 11.4, { width: 565.6, height: 92.4 });
        pdf.restore();
      } else {
        let size = 20;
        pdf.font('vb').fontSize(size);
        while (size > 12 && pdf.widthOfString(p.companyName) > 340) {
          size -= 1;
          pdf.fontSize(size);
        }
        pdf.fillColor('#000000').text(p.companyName, 24, 30, { width: 350, lineBreak: true, height: 32 });
        text(`GST NO : ${p.companyGstin}`, 24, 82, 'vb', 9);
        text(`PAN : ${p.companyPan}`, 24, 96, 'vb', 9);
        p.letterheadAddress.forEach((line, i) => {
          const width = pdf.font('vr').fontSize(8).widthOfString(line);
          text(line, 570 - width, 36 + i * 11, 'vr', 8);
        });
      }
      const title = 'PURCHASE ORDER';
      center(title, PAGE_W / 2 - 22.6, 138.2, 'vb', 9);
      hline(144.3, LEFT, 576.4, 1.2);
    };

    const vendorIdentity = () => {
      text('Vendor Code  :', 9.8, 156.4, 'vb');
      text(p.vendorCode, 91.5, 156.4, 'vb');
      text('GSTIN :', 50, 169.5, 'vb');
      text(p.vendorGstin, 86, 169.5, 'vb');
      text('M/S.', 8.5, 184.5, 'vb');
      const names = wrap(pdf, p.vendorName, 290, 'vb');
      names.forEach((line, i) => text(line, 50.1, 184.5 + i * LINE, 'vb'));
    };

    const poNumberBlock = (baseline: number) => {
      text('P.O. No.', 357.9, baseline, 'vb');
      text(':', 415.2, baseline, 'vb');
      text(p.poNo, 421.5, baseline, 'vb');
    };

    const itemHeader = () => {
      vendorIdentity();
      const addressLines = wrap(pdf, p.vendorAddress, 290, 'vr');
      addressLines.slice(0, 3).forEach((line, i) => text(line, 50.1, 202.9 + i * LINE));
      text('Kind Attn.', 9.6, 244.9);
      text(':', 55, 244.9);
      text(p.kindAttn, 61, 244.9);
      text('Reference', 8.6, 256.7);
      text(':', 55, 256.7);
      text(p.reference, 61, 256.7);

      poNumberBlock(184.7);
      const rightRows: [string, string, number][] = [
        ['P.O. Date', p.poDate, 205.2],
        ['Qtn. No.', p.quotationNo, 217.4],
        ['Qtn. Date', p.quotationDate, 228.4],
        ['Del Date', p.deliveryDate, 246.9],
      ];
      for (const [label, value, y] of rightRows) {
        text(label, 357.9, y);
        text(':', 415.2, y);
        text(value, 421.5, y);
      }

      hline(TABLE_HEAD_TOP, LEFT, RIGHT, 0.4, '#8a8a8a');
      hline(TABLE_HEAD_BOTTOM, LEFT, RIGHT, 0.4, '#8a8a8a');
      text('No.', 4.9, 286.1, 'vb');
      text('Item Details', 25.6, 286.1, 'vb');
      text('HSN/SAC', 249.2, 287.3, 'vb');
      text('GST', 301.7, 287.3, 'vb');
      center('%', 312, 297.1, 'vb');
      text('UOM', 331.1, 287.3, 'vb');
      text('Quantity', 378.7, 287.3, 'vb');
      text('Rate', 461.7, 287.3, 'vb');
      center('(INR)', 472.7, 297.1, 'vb');
      text('Amount', 517.9, 288.4, 'vb');
      center('(INR)', 543.6, 297.1, 'vb');
    };

    const footer = () => {
      hline(FOOTER_RULE + 0.4, LEFT, 576.4, 1);
      text(`P.O. No. & Date : ${p.poNo} - ${p.poDateFooter}`, 14.7, 827.9);
    };

    type Row = { line: PurchaseOrderLine; details: string[]; height: number };
    const rows: Row[] = p.lines.map((line) => {
      const details = wrap(pdf, line.details, DETAIL_WIDTH, 'vr');
      if (!details.length) details.push('');
      const height = details.length * LINE + 9.7;
      return { line, details, height };
    });

    const itemPages: Row[][] = [];
    let current: Row[] = [];
    let used = 0;
    for (const row of rows) {
      const lastBaseline = ROW_FIRST + used + (row.details.length - 1) * LINE;
      if (current.length && lastBaseline > ITEMS_BOTTOM - 8) {
        itemPages.push(current);
        current = [];
        used = 0;
      }
      current.push(row);
      used += row.height;
    }
    itemPages.push(current);

    const drawRows = (list: Row[]) => {
      let y = ROW_FIRST;
      for (const row of list) {
        const l = row.line;
        text(String(l.no), 12.2, y);
        row.details.forEach((line, k) => text(line, DETAIL_X, y + k * LINE));
        right(l.hsn, 294.4, y);
        center(l.gst, 312, y);
        center(l.uom, 343.3, y);
        right(l.qty, 420.2, y);
        right(l.rate, 485, y);
        right(l.amount, 556.9, y);
        y += row.height;
        hline(y - 7.2, LEFT, RIGHT, 0.2, '#c4c4c4');
      }
      return y;
    };

    const drawTotals = () => {
      text('Total Qty :', 282.1, TOTAL_QTY_Y + 1.2);
      right(p.totalQty, 419, TOTAL_QTY_Y + 1.2);
      // Discount and round-off add rows. Keep every total inside the box above the amount in words.
      const count = Math.max(1, p.totals.length);
      const step = count <= 5 ? 10.4 : Math.min(10.4, (TOTALS_BOTTOM - TOTALS_TOP - 10) / count);
      const first = count <= 5 ? 702.8 : TOTALS_TOP + 4 + step * 0.8;
      hline(TOTALS_TOP, LEFT, RIGHT, 0.4, '#777777');
      vline(TOTALS_DIVIDER, TOTALS_TOP, TOTALS_BOTTOM);
      p.totals.forEach((row, i) => {
        const y = first + i * step;
        text(row.label, 339.6, y);
        right(row.amount, 557.1, y);
      });
      hline(TOTALS_BOTTOM, LEFT, RIGHT, 1);
      text(`Amount In Words : ${poAmountWords(p.grandTotal)}`, 7.3, WORDS_Y + 1.4, 'vb');
    };

    itemPages.forEach((list, index) => {
      if (index > 0) pdf.addPage();
      letterhead();
      itemHeader();
      drawRows(list);
      if (index === itemPages.length - 1) drawTotals();
      footer();
    });

    // Terms and signatures follow on their own page, as on the printed purchase order.
    pdf.addPage();
    letterhead();
    vendorIdentity();
    poNumberBlock(184.7);
    text('Terms & Conditions :-', 11, 199.3, 'vb');
    let ty = 211.1;
    for (const term of p.terms) {
      text(term.label, 11, ty, 'vb');
      const values = wrap(pdf, term.value, 430, 'vr');
      if (!values.length) {
        text(':', 101.3, ty);
        ty += 11.4;
        continue;
      }
      values.forEach((value, i) => {
        if (i === 0) text(':', 101.3, ty);
        text(value, 107, ty);
        ty += 11.4;
      });
    }
    if (p.otherTerms.trim()) {
      for (const line of wrap(pdf, p.otherTerms.trim(), 540, 'vr')) {
        text(line, 11, ty);
        ty += 11;
      }
    }
    const signTop = Math.max(257.7, p.terms.length === 4 && !p.otherTerms.trim() && ty <= 257 ? 257.7 : ty + 6);
    hline(signTop, LEFT, RIGHT, 1);
    vline(282.6, signTop, signTop + 85.7);
    text(`For, ${p.signatureName}`, 292, signTop + 11.4, 'vb');
    const signBase = signTop + 66.5;
    center('Prepared By', 315, signBase);
    center('Authorised By', 481, signBase);
    if (p.preparedBy) center(`( ${p.preparedBy} )`, 315, signBase + 8.6);
    if (p.authorisedBy) center(`( ${p.authorisedBy} )`, 466.7, signBase + 10.1);
    hline(signTop + 85.7, LEFT, RIGHT, 1);
    footer();

    const range = pdf.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      pdf.switchToPage(i);
      const label = `Page ${i - range.start + 1} of ${range.count}`;
      right(label, 535.1, 829.1);
      if (p.watermark) {
        pdf.save().rotate(-35, { origin: [306, 420] }).font('vb').fontSize(80).fillColor('#f0745f').opacity(0.25)
          .text(p.watermark, 60, 380, { width: 490, align: 'center', lineBreak: false }).restore();
      }
    }
    pdf.end();
  });
}
