import { amountInWords, formatIndianNumber } from '@sumesh/domain';
import {
  A4_WIDTH,
  PDF_LEFT,
  PDF_RIGHT,
  PDF_WIDTH,
  createPrintPdf,
  drawSingleLine,
  drawUnifiedHeader,
  drawUnifiedPageFooter,
  drawWatermark,
  measureTextWidth,
  registerPrintFonts,
  wrapPrintText,
} from './pdf-layout.js';

export interface GenericDocLine {
  no: number;
  itemCode: string;
  details: string;
  hsn: string;
  uom: string;
  qty: string;
  qtyValue: number;
  rate: string;
  discountPct: string;
  gstPct: string;
  amount: string;
  extra: Record<string, string>;
}

export interface GenericLineCol {
  key: string;
  label: string;
  align: 'left' | 'right' | 'center';
}

export interface GenericKV {
  label: string;
  value: string;
  bold?: boolean;
}

export interface GenericSection {
  label: string;
  text: string;
}

export interface GenericTotalRow {
  label: string;
  amount: string;
  bold?: boolean;
}

export interface GenericDocPrint {
  docType: string;
  title: string;
  docLabel: string;
  docNo: string;
  docDateSlash: string;
  docDateDash: string;
  notice?: string | null;
  companyName: string;
  companyGstin: string;
  companyPan: string;
  companyCin?: string | null;
  useLetterheadImage: boolean;
  letterheadAddress: string[];
  letterheadFooter?: string | null;
  partyKind: 'customer' | 'vendor' | 'none';
  partyCode?: string;
  partyName: string;
  partyAddress: string;
  partyPhone: string;
  partyGstin: string;
  kindAttn: string;
  consigneeName: string;
  consigneeAddress: string;
  headerMeta: GenericKV[];
  extraMeta: GenericKV[];
  subject: string;
  isTax: boolean;
  isJournal: boolean;
  lines: GenericDocLine[];
  extraLineCols: GenericLineCol[];
  totalQty: string;
  totals: GenericTotalRow[];
  grandTotal: string;
  reverseCharge: boolean;
  adjustedTotal: string;
  balanceDue: string;
  tdsAmount: string;
  sections: GenericSection[];
  terms: string;
  notes: string;
  bankText: string;
  irn?: {
    irn: string;
    ackNo: string;
    ackDate: string;
    ewbNo: string;
    qrPng: Buffer | null;
  } | null;
  signatureName: string;
  preparedBy: string;
  authorisedBy: string;
  watermark: string | null;
}

const CONTENT_BOTTOM = 798;
const BODY_SIZE = 7.4;
const BODY_LINE = 10.2;
const TABLE_SIZE = 7.1;
const TABLE_LINE = 9.6;

type TableCol = {
  key: string;
  header: string;
  width: number;
  align: 'left' | 'right' | 'center';
};

export function renderGenericDocument(p: GenericDocPrint): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    const pdf = createPrintPdf(`${p.docLabel} ${p.docNo}`, p.companyName);
    const chunks: Buffer[] = [];
    pdf.on('data', (b: Buffer) => chunks.push(b));
    pdf.on('end', () => resolve(Buffer.concat(chunks)));
    pdf.on('error', reject);

    const { hasRupeeInPrimary } = registerPrintFonts(pdf);
    pdf.fillColor('#000000').strokeColor('#000000');

    const text = (s: string, x: number, baseline: number, font: 'vr' | 'vb' = 'vr', size = BODY_SIZE, color = '#000000') =>
      drawSingleLine(pdf, s, x, baseline, font, size, hasRupeeInPrimary, color);

    const right = (s: string, edge: number, baseline: number, font: 'vr' | 'vb' = 'vr', size = BODY_SIZE, color = '#000000') => {
      if (!s) return;
      const w = measureTextWidth(pdf, s, font, size, hasRupeeInPrimary);
      text(s, edge - w, baseline, font, size, color);
    };

    const center = (s: string, mid: number, baseline: number, font: 'vr' | 'vb' = 'vr', size = BODY_SIZE, color = '#000000') => {
      if (!s) return;
      const w = measureTextWidth(pdf, s, font, size, hasRupeeInPrimary);
      text(s, mid - w / 2, baseline, font, size, color);
    };

    const wrap = (s: string, width: number, font: 'vr' | 'vb' = 'vr', size = BODY_SIZE) =>
      wrapPrintText(pdf, s, width, font, size, hasRupeeInPrimary);

    const hline = (y: number, x1 = PDF_LEFT, x2 = PDF_RIGHT, width = 0.6, color = '#000000') => {
      pdf.lineWidth(width).strokeColor(color).moveTo(x1, y).lineTo(x2, y).stroke();
      pdf.strokeColor('#000000');
    };

    const vline = (x: number, y1: number, y2: number, width = 0.6, color = '#000000') => {
      pdf.lineWidth(width).strokeColor(color).moveTo(x, y1).lineTo(x, y2).stroke();
      pdf.strokeColor('#000000');
    };

    const startHeader = (): number =>
      drawUnifiedHeader(
        pdf,
        {
          companyName: p.companyName,
          companyGstin: p.companyGstin,
          companyPan: p.companyPan,
          useLetterheadImage: p.useLetterheadImage,
          letterheadAddress: p.letterheadAddress,
          title: p.title,
          notice: p.notice,
        },
        hasRupeeInPrimary,
      );

    let y = startHeader();

    const newPage = (afterHeader?: () => void) => {
      pdf.addPage();
      y = startHeader();
      afterHeader?.();
    };

    const ensureSpace = (needed: number, afterHeader?: () => void) => {
      if (y + needed > CONTENT_BOTTOM) {
        newPage(afterHeader);
      }
    };

    // ── 1. Party & Document Info Box ─────────────────────────────────────────
    const boxTop = y;
    if (p.partyKind !== 'none') {
      const midX = 320.9;
      const leftW = midX - PDF_LEFT - 12;
      const partyHeading = p.partyKind === 'vendor' ? "Vendor's Name & Address" : "Buyer's Name & Address";

      let ly = boxTop + 12;
      text(partyHeading, PDF_LEFT + 5, ly, 'vb', 7.3);
      ly += 12;

      const nameStartX = PDF_LEFT + 32;
      text('M/S.', PDF_LEFT + 5, ly, 'vb', BODY_SIZE);
      const nameLines = wrap((p.partyName || '—').toUpperCase(), leftW - 28, 'vb', BODY_SIZE);
      for (const line of nameLines) {
        text(line, nameStartX, ly, 'vb', BODY_SIZE);
        ly += BODY_LINE;
      }

      if (p.partyAddress) {
        for (const line of wrap(p.partyAddress, leftW - 28, 'vr', BODY_SIZE).slice(0, 4)) {
          text(line, nameStartX, ly, 'vr', BODY_SIZE);
          ly += BODY_LINE;
        }
      }
      if (p.partyPhone) {
        text(`Ph. No. : ${p.partyPhone}`, nameStartX, ly, 'vr', BODY_SIZE);
        ly += BODY_LINE;
      }
      if (p.partyGstin) {
        text(`GSTIN : ${p.partyGstin}`, nameStartX, ly, 'vb', BODY_SIZE);
        ly += BODY_LINE;
      }
      if (p.partyCode) {
        text(`${p.partyKind === 'vendor' ? 'Vendor' : 'Customer'} Code : ${p.partyCode}`, nameStartX, ly, 'vr', 7);
        ly += BODY_LINE;
      }
      if (p.kindAttn) {
        text(`Kind Attn. : ${p.kindAttn}`, PDF_LEFT + 5, ly, 'vr', BODY_SIZE);
        ly += BODY_LINE;
      }

      if (p.consigneeAddress && (p.consigneeAddress !== p.partyAddress || (p.consigneeName && p.consigneeName !== p.partyName))) {
        ly += 2;
        hline(ly - 6, PDF_LEFT + 4, midX - 4, 0.35, '#cbd5e1');
        text('Consignee / Ship To :', PDF_LEFT + 5, ly + 4, 'vb', 7.1);
        ly += 14;
        if (p.consigneeName) {
          for (const line of wrap(p.consigneeName.toUpperCase(), leftW - 28, 'vb', 7.1).slice(0, 2)) {
            text(line, nameStartX, ly, 'vb', 7.1);
            ly += 9.6;
          }
        }
        for (const line of wrap(p.consigneeAddress, leftW - 28, 'vr', 7.1).slice(0, 3)) {
          text(line, nameStartX, ly, 'vr', 7.1);
          ly += 9.6;
        }
      }

      // Right column: metadata key-value rows
      let ry = boxTop + 12;
      const labelX = midX + 6;
      const colonX = midX + 100;
      const valX = midX + 106;
      const valW = PDF_RIGHT - valX - 5;

      for (const kv of p.headerMeta) {
        const font: 'vr' | 'vb' = kv.bold ? 'vb' : 'vr';
        const vLines = wrap(kv.value || '—', valW, font, BODY_SIZE);
        const lLines = wrap(kv.label, 92, font, 7.1);
        const rowsCount = Math.max(lLines.length, vLines.length, 1);
        lLines.forEach((ll, idx) => text(ll, labelX, ry + idx * BODY_LINE, kv.bold ? 'vb' : 'vr', 7.1));
        text(':', colonX, ry, font, BODY_SIZE);
        vLines.forEach((vl, idx) => text(vl, valX, ry + idx * BODY_LINE, font, BODY_SIZE));
        ry += rowsCount * BODY_LINE + 1.5;
      }

      const boxBottom = Math.max(ly, ry) + 2;
      vline(PDF_LEFT, boxTop, boxBottom, 0.7);
      vline(midX, boxTop, boxBottom, 0.7);
      vline(PDF_RIGHT, boxTop, boxBottom, 0.7);
      hline(boxBottom, PDF_LEFT, PDF_RIGHT, 0.8);
      y = boxBottom;
    } else {
      // Party === 'none': arranged 2-column Document Details grid across full width
      const midX = PDF_LEFT + PDF_WIDTH / 2;
      const half = Math.ceil(p.headerMeta.length / 2);
      const leftList = p.headerMeta.slice(0, half);
      const rightList = p.headerMeta.slice(half);

      const drawMetaCol = (items: GenericKV[], x0: number, colWidth: number): number => {
        let cy = boxTop + 12;
        const colonX = x0 + 102;
        const valX = x0 + 108;
        const valW = colWidth - 114;
        for (const kv of items) {
          const font: 'vr' | 'vb' = kv.bold ? 'vb' : 'vr';
          const vLines = wrap(kv.value || '—', valW, font, BODY_SIZE);
          const lLines = wrap(kv.label, 96, 'vb', 7.1);
          const rowsCount = Math.max(lLines.length, vLines.length, 1);
          lLines.forEach((ll, idx) => text(ll, x0 + 5, cy + idx * BODY_LINE, 'vb', 7.1));
          text(':', colonX, cy, font, BODY_SIZE);
          vLines.forEach((vl, idx) => text(vl, valX, cy + idx * BODY_LINE, font, BODY_SIZE));
          cy += rowsCount * BODY_LINE + 1.5;
        }
        return cy;
      };

      const ly = drawMetaCol(leftList, PDF_LEFT, PDF_WIDTH / 2);
      const ry = drawMetaCol(rightList, midX, PDF_WIDTH / 2);
      const boxBottom = Math.max(ly, ry, boxTop + 26) + 2;
      vline(PDF_LEFT, boxTop, boxBottom, 0.7);
      vline(midX, boxTop, boxBottom, 0.5, '#94a3b8');
      vline(PDF_RIGHT, boxTop, boxBottom, 0.7);
      hline(boxBottom, PDF_LEFT, PDF_RIGHT, 0.8);
      y = boxBottom;
    }

    // ── 2. Subject Bar ───────────────────────────────────────────────────────
    if (p.subject) {
      const subLines = wrap(p.subject, PDF_WIDTH - 62, 'vb', BODY_SIZE);
      const subH = subLines.length * BODY_LINE + 8;
      ensureSpace(subH);
      const sy = y;
      pdf.rect(PDF_LEFT, sy, PDF_WIDTH, subH).fill('#f4f6f9');
      pdf.fillColor('#000000');
      text('Subject :', PDF_LEFT + 5, sy + 11, 'vb', BODY_SIZE);
      subLines.forEach((line, idx) => text(line, PDF_LEFT + 54, sy + 11 + idx * BODY_LINE, 'vb', BODY_SIZE));
      hline(sy + subH, PDF_LEFT, PDF_RIGHT, 0.6);
      vline(PDF_LEFT, sy, sy + subH, 0.7);
      vline(PDF_RIGHT, sy, sy + subH, 0.7);
      y = sy + subH;
    }

    // ── 3. Extra Details / Parameters Grid (when doc has many fields) ────────
    if (p.extraMeta.length > 0) {
      const drawGridHead = () => {
        pdf.rect(PDF_LEFT, y, PDF_WIDTH, 16).fill('#eef2f7');
        pdf.fillColor('#000000');
        text('DETAILS & SPECIFICATIONS', PDF_LEFT + 5, y + 11, 'vb', 7.2);
        hline(y, PDF_LEFT, PDF_RIGHT, 0.6);
        hline(y + 16, PDF_LEFT, PDF_RIGHT, 0.6);
        vline(PDF_LEFT, y, y + 16, 0.7);
        vline(PDF_RIGHT, y, y + 16, 0.7);
        y += 16;
      };
      ensureSpace(34);
      drawGridHead();

      const midX = PDF_LEFT + PDF_WIDTH / 2;
      const colW = PDF_WIDTH / 2;
      for (let i = 0; i < p.extraMeta.length; i += 2) {
        const leftKv = p.extraMeta[i]!;
        const rightKv = p.extraMeta[i + 1];
        const lValLines = wrap(leftKv.value, colW - 116, 'vr', BODY_SIZE);
        const rValLines = rightKv ? wrap(rightKv.value, colW - 116, 'vr', BODY_SIZE) : [];
        const lLabLines = wrap(leftKv.label, 98, 'vb', 7);
        const rLabLines = rightKv ? wrap(rightKv.label, 98, 'vb', 7) : [];
        const lineCount = Math.max(lValLines.length, rValLines.length, lLabLines.length, rLabLines.length, 1);
        const rowH = lineCount * BODY_LINE + 6;
        ensureSpace(rowH, drawGridHead);

        const rowTop = y;
        lLabLines.forEach((ll, idx) => text(ll, PDF_LEFT + 5, rowTop + 10 + idx * BODY_LINE, 'vb', 7));
        text(':', PDF_LEFT + 105, rowTop + 10, 'vr', BODY_SIZE);
        lValLines.forEach((vl, idx) => text(vl, PDF_LEFT + 111, rowTop + 10 + idx * BODY_LINE, 'vr', BODY_SIZE));

        if (rightKv) {
          rLabLines.forEach((rl, idx) => text(rl, midX + 5, rowTop + 10 + idx * BODY_LINE, 'vb', 7));
          text(':', midX + 105, rowTop + 10, 'vr', BODY_SIZE);
          rValLines.forEach((vl, idx) => text(vl, midX + 111, rowTop + 10 + idx * BODY_LINE, 'vr', BODY_SIZE));
        }

        vline(PDF_LEFT, rowTop, rowTop + rowH, 0.7);
        vline(midX, rowTop, rowTop + rowH, 0.4, '#cbd5e1');
        vline(PDF_RIGHT, rowTop, rowTop + rowH, 0.7);
        hline(rowTop + rowH, PDF_LEFT, PDF_RIGHT, 0.4, '#d7dee8');
        y = rowTop + rowH;
      }
      hline(y, PDF_LEFT, PDF_RIGHT, 0.7);
    }

    // ── 4. Line Items Table ──────────────────────────────────────────────────
    if (p.lines.length > 0) {
      y += 6;
      const cols = buildTableColumns(p);
      const colPositions: number[] = [];
      let cx = PDF_LEFT;
      for (const col of cols) {
        colPositions.push(cx);
        cx += col.width;
      }

      const drawTableHead = () => {
        ensureSpace(32);
        const headTop = y;
        const headH = 20;
        pdf.rect(PDF_LEFT, headTop, PDF_WIDTH, headH).fill('#eef2f7');
        pdf.fillColor('#000000');
        hline(headTop, PDF_LEFT, PDF_RIGHT, 0.7);
        hline(headTop + headH, PDF_LEFT, PDF_RIGHT, 0.7);
        cols.forEach((col, i) => {
          const x0 = colPositions[i]!;
          vline(x0, headTop, headTop + headH, i === 0 ? 0.7 : 0.4, i === 0 ? '#000000' : '#94a3b8');
          const mid = x0 + col.width / 2;
          if (col.align === 'right') right(col.header, x0 + col.width - 4, headTop + 12.5, 'vb', TABLE_SIZE);
          else if (col.align === 'center') center(col.header, mid, headTop + 12.5, 'vb', TABLE_SIZE);
          else text(col.header, x0 + 4, headTop + 12.5, 'vb', TABLE_SIZE);
        });
        vline(PDF_RIGHT, headTop, headTop + headH, 0.7);
        y = headTop + headH;
      };

      drawTableHead();

      for (const line of p.lines) {
        const cellLines: string[][] = cols.map((col) => {
          const raw = getCellValue(line, col.key);
          if (!raw) return [];
          if (col.key === 'details') return wrap(raw, col.width - 8, 'vr', TABLE_SIZE);
          if (col.width >= 70 && raw.length > 14) return wrap(raw, col.width - 8, 'vr', TABLE_SIZE);
          return [raw];
        });
        const maxLines = Math.max(1, ...cellLines.map((arr) => arr.length));
        const rowH = maxLines * TABLE_LINE + 6;
        ensureSpace(rowH, drawTableHead);

        const rowTop = y;
        cols.forEach((col, i) => {
          const x0 = colPositions[i]!;
          const linesForCell = cellLines[i]!;
          linesForCell.forEach((cl, li) => {
            const base = rowTop + 10.5 + li * TABLE_LINE;
            if (col.align === 'right') right(cl, x0 + col.width - 4, base, 'vr', TABLE_SIZE);
            else if (col.align === 'center') center(cl, x0 + col.width / 2, base, 'vr', TABLE_SIZE);
            else text(cl, x0 + 4, base, 'vr', TABLE_SIZE);
          });
          vline(x0, rowTop, rowTop + rowH, i === 0 ? 0.7 : 0.4, i === 0 ? '#000000' : '#cbd5e1');
        });
        vline(PDF_RIGHT, rowTop, rowTop + rowH, 0.7);
        hline(rowTop + rowH, PDF_LEFT, PDF_RIGHT, 0.4, '#d7dee8');
        y = rowTop + rowH;
      }
      hline(y, PDF_LEFT, PDF_RIGHT, 0.8);
    }

    // ── 5. Totals & Amount in Words Box ──────────────────────────────────────
    if (p.totals.length > 0 || p.isJournal) {
      if (p.isJournal) {
        // Journal totals row is already meaningful via debit/credit summary
        const debitSum = p.lines.reduce((s, l) => s + Number((l.extra.debit ?? '0').replace(/,/g, '') || 0), 0);
        const creditSum = p.lines.reduce((s, l) => s + Number((l.extra.credit ?? '0').replace(/,/g, '') || 0), 0);
        ensureSpace(22);
        const ty = y;
        pdf.rect(PDF_LEFT, ty, PDF_WIDTH, 18).fill('#f8fafc');
        pdf.fillColor('#000000');
        text('Total', PDF_LEFT + 280, ty + 12, 'vb', BODY_SIZE);
        right(`₹${formatIndianNumber(debitSum.toFixed(2), 2)}`, PDF_RIGHT - 84, ty + 12, 'vb', BODY_SIZE);
        right(`₹${formatIndianNumber(creditSum.toFixed(2), 2)}`, PDF_RIGHT - 4, ty + 12, 'vb', BODY_SIZE);
        vline(PDF_LEFT, ty, ty + 18, 0.7);
        vline(PDF_RIGHT, ty, ty + 18, 0.7);
        hline(ty + 18, PDF_LEFT, PDF_RIGHT, 0.8);
        y = ty + 18;
      } else {
        const divX = 340;
        const leftTextW = divX - PDF_LEFT - 12;
        const wordsText = `Amount In Words : ${amountInWords(p.grandTotal || '0')}`;
        const wordLines = wrap(wordsText, leftTextW, 'vb', 7.2);

        const leftExtras: string[] = [];
        if (p.lines.length > 0 && p.totalQty) leftExtras.push(`Total Qty : ${p.totalQty}`);
        if (p.reverseCharge) leftExtras.push('Tax payable on reverse charge : Yes');
        if (Number(p.adjustedTotal) !== 0) {
          leftExtras.push(`Less: Advance Adjusted : ₹${formatIndianNumber(p.adjustedTotal)}`);
          leftExtras.push(`Balance Payable : ₹${formatIndianNumber(p.balanceDue)}`);
        }
        if (Number(p.tdsAmount) !== 0) leftExtras.push(`TDS Deducted : ₹${formatIndianNumber(p.tdsAmount)}`);

        const leftH = (wordLines.length + leftExtras.length) * BODY_LINE + 12;
        const rightH = p.totals.length * 12.5 + 10;
        const boxH = Math.max(leftH, rightH, 36);

        ensureSpace(boxH + 4);
        const top = y;
        let ly = top + 12;
        if (leftExtras.length > 0 && leftExtras[0]!.startsWith('Total Qty')) {
          text(leftExtras.shift()!, PDF_LEFT + 6, ly, 'vb', 7.2);
          ly += BODY_LINE + 2;
        }
        for (const wl of wordLines) {
          text(wl, PDF_LEFT + 6, ly, 'vb', 7.2);
          ly += BODY_LINE;
        }
        for (const ex of leftExtras) {
          text(ex, PDF_LEFT + 6, ly + 2, 'vr', 7.1);
          ly += BODY_LINE;
        }

        let ry = top + 12;
        p.totals.forEach((row, idx) => {
          const isLast = idx === p.totals.length - 1;
          if (isLast && p.totals.length > 1) {
            hline(ry - 8.5, divX, PDF_RIGHT, 0.5, '#94a3b8');
            ry += 2;
          }
          const font: 'vr' | 'vb' = row.bold ? 'vb' : 'vr';
          const sz = row.bold ? 8 : 7.3;
          text(row.label, divX + 6, ry, font, sz);
          right(row.amount, PDF_RIGHT - 6, ry, font, sz);
          ry += 12.5;
        });

        vline(PDF_LEFT, top, top + boxH, 0.7);
        vline(divX, top, top + boxH, 0.6);
        vline(PDF_RIGHT, top, top + boxH, 0.7);
        hline(top + boxH, PDF_LEFT, PDF_RIGHT, 0.8);
        y = top + boxH;
      }
    }

    // ── 6. Narrative Sections, Terms, Remarks, Bank, IRN ─────────────────────
    const drawTitledBlock = (label: string, body: string) => {
      if (!body.trim()) return;
      const lines = wrap(body.trim(), PDF_WIDTH - 12, 'vr', BODY_SIZE);
      const neededFirst = 26;
      ensureSpace(neededFirst);
      y += 6;
      text(`${label} :-`, PDF_LEFT + 4, y + 8, 'vb', 7.3);
      y += 14;
      for (const line of lines) {
        ensureSpace(BODY_LINE + 4);
        text(line, PDF_LEFT + 6, y + 6, 'vr', BODY_SIZE);
        y += BODY_LINE;
      }
    };

    for (const sec of p.sections) {
      drawTitledBlock(sec.label, sec.text);
    }
    if (p.terms.trim()) drawTitledBlock('Terms & Conditions', p.terms);
    if (p.notes.trim()) drawTitledBlock('Remarks', p.notes);

    if (p.bankText) {
      const bankLines = wrap(p.bankText, PDF_WIDTH - 12, 'vr', 7.1);
      const bh = bankLines.length * BODY_LINE + 10;
      ensureSpace(bh + 6);
      y += 6;
      const top = y;
      pdf.rect(PDF_LEFT, top, PDF_WIDTH, bh).fill('#f8fafc');
      pdf.fillColor('#000000');
      bankLines.forEach((bl, idx) => text(bl, PDF_LEFT + 6, top + 12 + idx * BODY_LINE, idx === 0 ? 'vb' : 'vr', 7.1));
      hline(top, PDF_LEFT, PDF_RIGHT, 0.5, '#94a3b8');
      hline(top + bh, PDF_LEFT, PDF_RIGHT, 0.5, '#94a3b8');
      vline(PDF_LEFT, top, top + bh, 0.7);
      vline(PDF_RIGHT, top, top + bh, 0.7);
      y = top + bh;
    }

    if (p.irn) {
      const irnH = p.irn.qrPng ? 74 : 36;
      ensureSpace(irnH + 8);
      y += 6;
      const top = y;
      hline(top, PDF_LEFT, PDF_RIGHT, 0.6);
      text(`IRN : ${p.irn.irn}`, PDF_LEFT + 6, top + 14, 'vb', 7.1);
      text(
        `Ack No. : ${p.irn.ackNo}   ·   Ack Date : ${p.irn.ackDate}${p.irn.ewbNo ? `   ·   E-Way Bill : ${p.irn.ewbNo}` : ''}`,
        PDF_LEFT + 6,
        top + 27,
        'vr',
        7.1,
      );
      if (p.irn.qrPng) {
        pdf.image(p.irn.qrPng, PDF_RIGHT - 70, top + 4, { width: 64, height: 64 });
      }
      hline(top + irnH, PDF_LEFT, PDF_RIGHT, 0.6);
      vline(PDF_LEFT, top, top + irnH, 0.7);
      vline(PDF_RIGHT, top, top + irnH, 0.7);
      y = top + irnH;
    }

    // ── 7. Statutory & Signature Block (matching RDC & PO footer style) ──────
    const footerLines = p.letterheadFooter ? wrap(p.letterheadFooter.trim(), 256, 'vr', 6.6) : [];
    const signBoxH = Math.max(82, 44 + footerLines.length * 9);
    if (y + signBoxH + 10 > CONTENT_BOTTOM) {
      newPage();
    }
    const signTop = Math.max(y + 10, CONTENT_BOTTOM - signBoxH);
    const signBottom = signTop + signBoxH;
    const signDivX = 284.15;

    hline(signTop, PDF_LEFT, PDF_RIGHT, 0.8);
    vline(PDF_LEFT, signTop, signBottom, 0.7);
    vline(signDivX, signTop, signBottom, 0.7);
    vline(PDF_RIGHT, signTop, signBottom, 0.7);
    hline(signBottom, PDF_LEFT, PDF_RIGHT, 0.8);

    // Left: Company GSTIN / PAN / CIN / Declaration
    let slY = signTop + 14;
    text('GSTIN', PDF_LEFT + 6, slY, 'vb', 7.2);
    text(':', PDF_LEFT + 68, slY, 'vb', 7.2);
    text(p.companyGstin, PDF_LEFT + 76, slY, 'vr', 7.2);
    slY += 12;
    text('PAN', PDF_LEFT + 6, slY, 'vb', 7.2);
    text(':', PDF_LEFT + 68, slY, 'vb', 7.2);
    text(p.companyPan, PDF_LEFT + 76, slY, 'vr', 7.2);
    if (p.companyCin) {
      slY += 12;
      text('CIN', PDF_LEFT + 6, slY, 'vb', 7.2);
      text(':', PDF_LEFT + 68, slY, 'vb', 7.2);
      text(p.companyCin, PDF_LEFT + 76, slY, 'vr', 7.2);
    }
    if (footerLines.length > 0) {
      slY += 12;
      for (const fl of footerLines) {
        text(fl, PDF_LEFT + 6, slY, 'vr', 6.6, '#333333');
        slY += 9;
      }
    }

    // Right: For <Company>, Prepared By & Authorised Signatory
    text(`For, ${p.signatureName}`, signDivX + 10, signTop + 14, 'vb', 7.6);
    const sigLineY = signBottom - 20;
    center('Prepared By', signDivX + 68, sigLineY, 'vr', 7.2);
    center('Authorised Signatory', PDF_RIGHT - 72, sigLineY, 'vr', 7.2);
    if (p.preparedBy) center(`( ${p.preparedBy} )`, signDivX + 68, sigLineY + 10, 'vr', 6.8);
    if (p.authorisedBy) center(`( ${p.authorisedBy} )`, PDF_RIGHT - 72, sigLineY + 10, 'vr', 6.8);

    // ── 8. Every-page Footer & Watermark ─────────────────────────────────────
    const range = pdf.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      pdf.switchToPage(i);
      drawUnifiedPageFooter(
        pdf,
        {
          docLabel: p.docLabel,
          docNo: p.docNo,
          docDate: p.docDateDash,
          pageNumber: i - range.start + 1,
          totalPages: range.count,
        },
        hasRupeeInPrimary,
      );
      if (p.watermark) {
        drawWatermark(pdf, p.watermark, A4_WIDTH);
      }
    }

    pdf.end();
  });
}

function buildTableColumns(p: GenericDocPrint): TableCol[] {
  if (p.isJournal) {
    return [
      { key: 'no', header: 'No.', width: 26, align: 'center' },
      { key: 'extra:account', header: 'Ledger Code', width: 105, align: 'left' },
      { key: 'details', header: 'Particulars / Narration', width: 270.75, align: 'left' },
      { key: 'extra:debit', header: 'Debit (₹)', width: 80, align: 'right' },
      { key: 'extra:credit', header: 'Credit (₹)', width: 80, align: 'right' },
    ];
  }

  if (p.isTax) {
    const hasDisc = p.lines.some((l) => l.discountPct && Number(l.discountPct) !== 0);
    if (hasDisc) {
      return [
        { key: 'no', header: 'No.', width: 22, align: 'center' },
        { key: 'details', header: 'Item Details', width: 194, align: 'left' },
        { key: 'hsn', header: 'HSN/SAC', width: 48, align: 'center' },
        { key: 'uom', header: 'UOM', width: 36, align: 'center' },
        { key: 'qty', header: 'Qty', width: 48, align: 'right' },
        { key: 'rate', header: 'Rate (₹)', width: 62, align: 'right' },
        { key: 'disc', header: 'Disc%', width: 34, align: 'right' },
        { key: 'gst', header: 'GST%', width: 36, align: 'center' },
        { key: 'amount', header: 'Amount (₹)', width: 81.75, align: 'right' },
      ];
    }
    return [
      { key: 'no', header: 'No.', width: 22, align: 'center' },
      { key: 'details', header: 'Item Details', width: 228, align: 'left' },
      { key: 'hsn', header: 'HSN/SAC', width: 48, align: 'center' },
      { key: 'uom', header: 'UOM', width: 36, align: 'center' },
      { key: 'qty', header: 'Qty', width: 50, align: 'right' },
      { key: 'rate', header: 'Rate (₹)', width: 64, align: 'right' },
      { key: 'gst', header: 'GST%', width: 36, align: 'center' },
      { key: 'amount', header: 'Amount (₹)', width: 77.75, align: 'right' },
    ];
  }

  // Non-tax documents: dynamically include itemCode + extraLineCols
  const hasCodes = p.lines.some((l) => Boolean(l.itemCode));
  const extraCols: TableCol[] = p.extraLineCols.map((ec) => ({
    key: `extra:${ec.key}`,
    header: ec.label,
    width: ec.align === 'right' ? 58 : ec.key === 'reason' ? 96 : 64,
    align: ec.align,
  }));

  const showHsn = extraCols.length === 0 && p.lines.some((l) => Boolean(l.hsn));
  const fixedW =
    24 + // no
    (hasCodes ? 62 : 0) +
    (showHsn ? 52 : 0) +
    40 + // uom
    54 + // qty
    extraCols.reduce((s, c) => s + c.width, 0);

  const detailW = Math.max(140, PDF_WIDTH - fixedW);

  const cols: TableCol[] = [{ key: 'no', header: 'No.', width: 24, align: 'center' }];
  if (hasCodes) cols.push({ key: 'itemCode', header: 'Item Code', width: 62, align: 'left' });
  cols.push({ key: 'details', header: 'Item Details', width: detailW, align: 'left' });
  if (showHsn) cols.push({ key: 'hsn', header: 'HSN/SAC', width: 52, align: 'center' });
  cols.push({ key: 'uom', header: 'UOM', width: 40, align: 'center' });
  cols.push({ key: 'qty', header: 'Qty', width: 54, align: 'right' });
  cols.push(...extraCols);

  // Ensure exact PDF_WIDTH sum (absorbing rounding into details column)
  const totalW = cols.reduce((s, c) => s + c.width, 0);
  const diff = PDF_WIDTH - totalW;
  const det = cols.find((c) => c.key === 'details');
  if (det && Math.abs(diff) > 0.01) det.width += diff;

  return cols;
}

function getCellValue(line: GenericDocLine, key: string): string {
  if (key.startsWith('extra:')) {
    return line.extra[key.slice(6)] ?? '';
  }
  switch (key) {
    case 'no':
      return String(line.no);
    case 'itemCode':
      return line.itemCode;
    case 'details':
      return line.details;
    case 'hsn':
      return line.hsn;
    case 'uom':
      return line.uom;
    case 'qty':
      return line.qty;
    case 'rate':
      return line.rate;
    case 'disc':
      return line.discountPct;
    case 'gst':
      return line.gstPct;
    case 'amount':
      return line.amount;
    default:
      return '';
  }
}
