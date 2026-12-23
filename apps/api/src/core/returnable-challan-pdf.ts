import { existsSync } from 'node:fs';
import { formatDate } from '@sumesh/domain';
import { LETTERHEAD_IMAGE, createPrintPdf, registerPrintFonts, wrapPrintText, type PdfDoc } from './pdf-layout.js';

/** Standard remark printed on every returnable challan. */
export const RETURNABLE_CHALLAN_REMARK =
  "We hereby request the vendor to check first and then receive each and every material as mentioned in this challan copy. If anything is LESS/MORE or in IMPROPER condition, please IMMEDIATELY contact the management, as the complaint will not be entertained at the time of RETURNING of GOOD's. And you are also requested to return the signed & stamped DUPLICATE COPY of this RETURNABLE CHALLAN during the returning of GOOD's.";

export interface ReturnableChallanLine {
  no: number;
  itemCode: string;
  details: string;
  hsn: string;
  uom: string;
  qty: string;
}

export interface ReturnableChallanPrint {
  title: string;
  companyName: string;
  companyGstin: string;
  companyPan: string;
  /** The letterhead image belongs to Sumesh Petroleum Pvt. Ltd. */
  useLetterheadImage: boolean;
  letterheadAddress: string[];
  challanNo: string;
  challanDate: string;
  buyerName: string;
  buyerAddress: string;
  buyerPhone: string;
  buyerGstin: string;
  kindAttn: string;
  consigneeName: string;
  consigneeAddress: string;
  lines: ReturnableChallanLine[];
  extraRemark: string;
  operatorName: string;
  driverDetails: string;
  signatureName: string;
  transporter: string;
  vehicleNo: string;
  lrNoDate: string;
  preparedBy: string;
  receivedBy: string;
  watermark: string | null;
}

type Pdf = PdfDoc;

const SIZE = 6.6;
const LINE = 9.6;
const LEFT = 14.4;
const RIGHT = 576.15;

// Positions measured from the Crystal Reports challan (A4, points from the top-left).
const TABLE_TOP = 301.55;
const TABLE_HEAD_BOTTOM = 317;
const ROW_FIRST = 327.4;
const TABLE_BOTTOM = 562.45;
const CONTINUATION_BOTTOM = 770;
const DETAIL_X = 137.4;
const DETAIL_WIDTH = 262;

const slashDate = (d: Date | string | null | undefined) => (d ? formatDate(d).replace(/-/g, '/') : '');

export function challanDate(d: Date | string | null | undefined) {
  return slashDate(d);
}

export function challanUom(uom: string | null | undefined): string {
  const u = (uom ?? '').trim();
  if (!u) return '';
  const key = u.toUpperCase().replace(/\.$/, '');
  const known: Record<string, string> = {
    NOS: 'Nos.', NO: 'Nos.', PCS: 'Pcs.', PC: 'Pcs.', LTR: 'Ltr.', LTRS: 'Ltr.', LT: 'Ltr.', LITRE: 'Ltr.', LITER: 'Ltr.',
    SET: 'Set', SETS: 'Set', MTR: 'Mtr.', MTRS: 'Mtr.', M: 'Mtr.', KG: 'Kg.', KGS: 'Kg.', HRS: 'Hrs.', DAY: 'Day', DAYS: 'Days',
  };
  if (known[key]) return known[key];
  return u.charAt(0).toUpperCase() + u.slice(1).toLowerCase();
}

export function challanQty(qty: string): string {
  const [whole, frac = ''] = qty.split('.');
  const sign = whole!.startsWith('-') ? '-' : '';
  const digits = whole!.replace('-', '');
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}${grouped}.${(frac + '000').slice(0, 3)}`;
}

function wrap(pdf: Pdf, text: string, width: number, font: 'vr' | 'vb', size = SIZE): string[] {
  return wrapPrintText(pdf, text, width, font, size, true);
}

export function renderReturnableChallan(p: ReturnableChallanPrint): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    const pdf = createPrintPdf(`${p.title} ${p.challanNo}`, p.companyName, [595, 841]);
    const chunks: Buffer[] = [];
    pdf.on('data', (b: Buffer) => chunks.push(b));
    pdf.on('end', () => resolve(Buffer.concat(chunks)));
    pdf.on('error', reject);

    registerPrintFonts(pdf);
    pdf.fillColor('#000000').strokeColor('#000000');

    const text = (s: string, x: number, baseline: number, font: 'vr' | 'vb' = 'vr', size = SIZE, opts: PDFKit.Mixins.TextOptions = {}) => {
      if (!s) return;
      pdf.font(font).fontSize(size).fillColor('#000000').text(s, x, baseline, { baseline: 'alphabetic', lineBreak: false, ...opts });
    };
    // Crystal Reports draws the thin rules with line width 0, the thinnest line the printer can draw.
    const hline = (y: number, x1 = LEFT, x2 = RIGHT, width = 0) => {
      pdf.lineWidth(width).moveTo(x1, y).lineTo(x2, y).stroke();
    };
    const vline = (x: number, y1: number, y2: number, width = 1) => {
      pdf.lineWidth(width).moveTo(x, y1).lineTo(x, y2).stroke();
    };

    const letterhead = () => {
      if (p.useLetterheadImage && existsSync(LETTERHEAD_IMAGE)) {
        // The printed challan clips the right edge of the letterhead image.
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
        pdf.fillColor('#000000').text(p.companyName, 30, 24, { width: 340, lineBreak: true, height: 32 });
        text(`GST NO : ${p.companyGstin}`, 30, 76, 'vb', 9);
        text(`PAN : ${p.companyPan}`, 30, 90, 'vb', 9);
        p.letterheadAddress.forEach((line, i) => text(line, 390, 30 + i * 11, 'vr', 7.5, { width: 180, align: 'right', lineBreak: true }));
      }
      hline(113.8, 14.4, 577.2, 1);
      hline(147.55, 14.4, 576.15, 1);
      const titleWidth = pdf.font('vb').fontSize(8.25).widthOfString('RETURNABLE CHALLAN');
      text('RETURNABLE CHALLAN', 240.4 + (titleWidth > 0 ? 0 : 0), 132.2, 'vb', 8.25);
    };

    const partyBlock = () => {
      text('Challan No.', 324.15, 159.1, 'vb');
      text(':', 378.9, 159.1, 'vb');
      text(p.challanNo, 388.65, 159.05, 'vb');
      text('Challan Date', 324.15, 170.4);
      text(':', 378.9, 170.4);
      text(p.challanDate, 388.65, 170.35);
      vline(320.9, 147.3, 301.5);

      text("Buyer's Name & Address", 16.65, 187.7, 'vb');
      text("Consignee's Name & Address", 324.15, 187.7, 'vb');

      const party = (name: string, address: string, x0: number, nameX: number, width: number) => {
        text('M/S.', x0, 207.2, 'vb');
        const nameLines = wrap(pdf, name.toUpperCase(), width, 'vb');
        nameLines.forEach((line, i) => text(line, nameX, 207.15 + i * LINE, 'vb'));
        let y = 220.7 + Math.max(0, nameLines.length - 1) * LINE;
        for (const line of wrap(pdf, address, width, 'vr')) {
          if (y > 252) break;
          text(line, nameX, y);
          y += LINE;
        }
      };
      party(p.buyerName, p.buyerAddress, 16.65, 50.4, 230);
      party(p.consigneeName, p.consigneeAddress, 324.15, 352.65, RIGHT - 352.65 - 4);

      text(`Ph.No. :  ${p.buyerPhone}`.trimEnd(), 50.4, 259.05);
      text(`GSTIN : ${p.buyerGstin}`, 50.4, 273.1, 'vb');
      text(`Kind. Attn. :  ${p.kindAttn}`.trimEnd(), 20, 291.2);

      hline(TABLE_TOP, 14.4, 580.7);
      hline(TABLE_HEAD_BOTTOM, 14.4, 579.3);
      text('No.', 19.85, 311.2, 'vb');
      text('Item Code', 37.65, 311.2, 'vb');
      text('Item Details', 137.4, 311.2, 'vb');
      text('HSN/SAC', 405.3, 311.2, 'vb');
      text('UOM', 463.65, 311.2, 'vb');
      text('Quantity', 531.65, 311.2, 'vb');
    };

    // In the printed challan the second line of an item's details sits 11.35 below the first line.
    // Later lines are 9.6 apart, and a blank line adds another 9.6.
    const detailOffset = (k: number) => (k === 0 ? 0 : 11.35 + (k - 1) * LINE);
    type Row = { line: ReturnableChallanLine; details: string[]; height: number; advance: number; first: boolean; last: boolean };
    const makeRow = (line: ReturnableChallanLine, details: string[], first: boolean, last: boolean): Row => {
      const count = Math.max(1, details.length);
      const lastOffset = detailOffset(count - 1);
      // Distance from this item's first baseline to the next item's first baseline.
      const advance = lastOffset + (count > 1 ? 13.05 : 14.8);
      return { line, details, height: lastOffset + LINE, advance, first, last };
    };
    const rows: Row[] = p.lines.map((line) => makeRow(line, wrap(pdf, line.details, DETAIL_WIDTH, 'vr'), true, true));

    // Split very long descriptions so a single item never runs past a page.
    const maxRow = CONTINUATION_BOTTOM - ROW_FIRST - 10;
    const pieces: Row[] = [];
    for (const row of rows) {
      if (row.height <= maxRow) {
        pieces.push(row);
        continue;
      }
      let perPage = 1;
      while (detailOffset(perPage) + LINE <= maxRow) perPage++;
      perPage = Math.max(1, perPage);
      for (let i = 0; i < row.details.length; i += perPage) {
        const details = row.details.slice(i, i + perPage);
        pieces.push(makeRow(row.line, details, i === 0, i + perPage >= row.details.length));
      }
    }

    // Pages before the last one use the space down to the lower part of the page.
    // The last page keeps the items above the remark and signature block.
    const pages: Row[][] = [];
    let index = 0;
    if (!pieces.length) pages.push([]);
    const endOf = (list: Row[], start: number) => {
      let y = ROW_FIRST;
      for (let i = start; i < start + list.length; i++) {
        if (i > start) y += list[i - start - 1]!.advance;
      }
      const last = list[list.length - 1];
      return last ? y + last.height - LINE : ROW_FIRST;
    };
    while (index < pieces.length) {
      const remaining: Row[] = [];
      let j = index;
      while (j < pieces.length) {
        const candidate = [...remaining, pieces[j]!];
        if (remaining.length && endOf(candidate, index) > TABLE_BOTTOM - 6) break;
        remaining.push(pieces[j]!);
        j++;
      }
      if (j === pieces.length) {
        pages.push(remaining);
        break;
      }
      const page: Row[] = [];
      while (index < pieces.length) {
        const candidate = [...page, pieces[index]!];
        if (page.length && endOf(candidate, index - page.length) > CONTINUATION_BOTTOM) break;
        page.push(pieces[index]!);
        index++;
      }
      pages.push(page);
    }
    // Keep the remark and signatures on the page with the last items when they fit together.
    // Otherwise move the trailing items onto the next page with that block.
    const lastPage = pages[pages.length - 1]!;
    const lastStart = pieces.length - lastPage.length;
    if (lastPage.length && endOf(lastPage, lastStart) > TABLE_BOTTOM - 6) {
      let keep = lastPage.length - 1;
      while (keep > 0 && endOf(lastPage.slice(keep), lastStart + keep) > TABLE_BOTTOM - 6) keep--;
      if (keep > 0) {
        const moved = lastPage.splice(keep);
        pages.push(moved);
      } else {
        pages.push([]);
      }
    }

    const drawRows = (list: Row[]) => {
      let y = ROW_FIRST;
      list.forEach((row, i) => {
        if (i > 0) y += list[i - 1]!.advance;
        if (row.first) {
          text(String(row.line.no), 28.22, y);
          text(row.line.itemCode, 37.65, y);
          const hsnWidth = pdf.font('vr').fontSize(SIZE).widthOfString(row.line.hsn);
          text(row.line.hsn, 422.74 - hsnWidth / 2, y);
          const uomWidth = pdf.font('vr').fontSize(SIZE).widthOfString(row.line.uom);
          text(row.line.uom, 472.24 - uomWidth / 2, y);
        }
        if (row.last) {
          const qty = row.line.qty;
          const qtyWidth = pdf.font('vr').fontSize(SIZE).widthOfString(qty);
          text(qty, 563.62 - qtyWidth, y);
        }
        row.details.forEach((line, k) => text(line, DETAIL_X, y + detailOffset(k)));
      });
      // Baseline of the last printed line.
      if (!list.length) return ROW_FIRST;
      const last = list[list.length - 1]!;
      return y + last.height - LINE;
    };

    const remarkLines = wrap(pdf, RETURNABLE_CHALLAN_REMARK, 412, 'vb');
    const extraLines = p.extraRemark.trim() ? wrap(pdf, p.extraRemark.trim(), 412, 'vb') : [];

    const footer = (tableEnd: number) => {
      // The remark follows the item table at the position used by the printed challan.
      const bottom = Math.max(TABLE_BOTTOM, tableEnd + 8.25);
      const shift = bottom - TABLE_BOTTOM;
      hline(bottom, 14.4, 578.6);
      let y = 573.95 + shift;
      text('Remark :-', 18.6, y, 'vb');
      for (const line of remarkLines) {
        text(line, 65.5, y, 'vb');
        y += LINE;
      }
      for (const line of extraLines) {
        text(line, 65.5, y, 'vb');
        y += LINE;
      }
      y += LINE;
      text(`Company's Operator Name:-  ${p.operatorName}`.trimEnd(), 65.5, y, 'vb');
      y += 19.2;
      text(`Driver's Detail's:- ${p.driverDetails}`.trimEnd(), 65.5, y, 'vb');

      const boxTop = Math.max(653.75 + shift, y + 3);
      const delta = boxTop - 653.75;
      hline(boxTop, 14.4, 579.3);
      text('For,', 285.9, 666.35 + delta, 'vb');
      text(p.signatureName, 308.4, 666.35 + delta, 'vb');
      text('GSTIN', 15.15, 666.35 + delta);
      text('PAN', 15.15, 677.6 + delta);
      text(':', 103.65, 666.35 + delta);
      text(':', 103.65, 677.6 + delta);
      text(p.companyGstin, 112.65, 666.35 + delta);
      text(p.companyPan, 112.65, 677.6 + delta);
      text('Authorised Signatory', 308.4, 703.85 + delta);
      hline(716.5 + delta, 14.4, 576.9, 1);
      vline(284.15, boxTop, 716.0 + delta);
      hline(721.5 + delta, 14.4, 576.15, 1);

      text('Transporter', 19.65, 732.8 + delta);
      text('Vehical No.', 19.65, 743.3 + delta);
      text('L.R.No. & Date', 19.65, 753.05 + delta);
      text(':', 85.65, 732.8 + delta);
      text(':', 85.65, 743.3 + delta);
      text(':', 85.65, 753.05 + delta);
      text(p.transporter, 91.65, 732.8 + delta);
      text(p.vehicleNo, 91.65, 743.25 + delta);
      text(p.lrNoDate, 91.65, 753.05 + delta);

      text('Prepared By', 282.15, 759.05 + delta);
      text('Received By', 465.15, 759.05 + delta);
      if (p.preparedBy) text(`( ${p.preparedBy} )`, 282.15, 771 + delta);
      if (p.receivedBy) text(`( ${p.receivedBy} )`, 465.15, 771 + delta);
      hline(778.1 + delta, 14.4, 586.3);
      hline(805.9, 14.4, 580.7);
    };

    pages.forEach((list, index) => {
      if (index > 0) pdf.addPage();
      letterhead();
      partyBlock();
      const end = drawRows(list);
      if (index === pages.length - 1) footer(end);
      else hline(Math.min(800, Math.max(TABLE_BOTTOM, end + 8.25)), 14.4, 578.6);
    });

    const range = pdf.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      pdf.switchToPage(i);
      const label = `Page ${i - range.start + 1} of ${range.count}`;
      pdf.font('vr').fontSize(SIZE);
      text(label, 542.59 - pdf.widthOfString(label), 818.1);
      if (p.watermark) {
        pdf.save().rotate(-35, { origin: [300, 420] }).font('vb').fontSize(80).fillColor(p.watermark === 'CANCELLED' ? '#f0745f' : '#b9c2ce').opacity(0.25)
          .text(p.watermark, 60, 380, { width: 480, align: 'center', lineBreak: false }).restore();
      }
    }
    pdf.end();
  });
}
