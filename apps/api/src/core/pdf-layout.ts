import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const PDFDocument = require('pdfkit') as typeof import('pdfkit');

export const PDF_ASSETS = join(import.meta.dirname, '..', '..', 'assets');
export const LETTERHEAD_IMAGE = join(PDF_ASSETS, 'print', 'sumesh-letterhead.png');
export const INTER_FONTS = {
  r: join(PDF_ASSETS, 'fonts', 'Inter-400.ttf'),
  m: join(PDF_ASSETS, 'fonts', 'Inter-600.ttf'),
  b: join(PDF_ASSETS, 'fonts', 'Inter-700.ttf'),
};

export type PdfDoc = InstanceType<typeof PDFDocument>;

export const A4_WIDTH = 595;
export const A4_HEIGHT = 841;
export const PDF_LEFT = 14.4;
export const PDF_RIGHT = 576.15;
export const PDF_WIDTH = PDF_RIGHT - PDF_LEFT;

/**
 * Resolve Verdana (the font used on the printed Returnable Challan and PO)
 * when available on the host OS, falling back to the bundled Inter fonts.
 */
export function resolvePrintFonts(): { r: string; b: string; ir: string; ib: string; hasRupeeInPrimary: boolean } {
  const dirs = [
    '/System/Library/Fonts/Supplemental',
    '/Library/Fonts',
    'C:\\Windows\\Fonts',
    '/usr/share/fonts/truetype/msttcorefonts',
    join(PDF_ASSETS, 'fonts'),
  ];
  for (const dir of dirs) {
    const r = join(dir, 'Verdana.ttf');
    const b = join(dir, 'Verdana Bold.ttf');
    if (existsSync(r) && existsSync(b)) {
      return { r, b, ir: INTER_FONTS.r, ib: INTER_FONTS.b, hasRupeeInPrimary: false };
    }
    const rl = join(dir, 'verdana.ttf');
    const bl = join(dir, 'verdanab.ttf');
    if (existsSync(rl) && existsSync(bl)) {
      return { r: rl, b: bl, ir: INTER_FONTS.r, ib: INTER_FONTS.b, hasRupeeInPrimary: false };
    }
  }
  return { r: INTER_FONTS.r, b: INTER_FONTS.b, ir: INTER_FONTS.r, ib: INTER_FONTS.b, hasRupeeInPrimary: true };
}

export function registerPrintFonts(pdf: PdfDoc): { hasRupeeInPrimary: boolean } {
  const fonts = resolvePrintFonts();
  pdf.registerFont('vr', fonts.r);
  pdf.registerFont('vb', fonts.b);
  pdf.registerFont('ir', fonts.ir);
  pdf.registerFont('ib', fonts.ib);
  return { hasRupeeInPrimary: fonts.hasRupeeInPrimary };
}

export function createPrintPdf(title: string, author: string, size: [number, number] = [A4_WIDTH, A4_HEIGHT]): PdfDoc {
  return new PDFDocument({
    size,
    margin: 0,
    bufferPages: true,
    info: { Title: title, Author: author },
  });
}

export function measureTextWidth(pdf: PdfDoc, str: string, font: 'vr' | 'vb', size: number, hasRupeeInPrimary: boolean): number {
  if (!str) return 0;
  if (hasRupeeInPrimary || !str.includes('₹')) {
    return pdf.font(font).fontSize(size).widthOfString(str);
  }
  let total = 0;
  const parts = str.split(/(₹)/g);
  for (const part of parts) {
    if (!part) continue;
    const f = part === '₹' ? (font === 'vb' ? 'ib' : 'ir') : font;
    total += pdf.font(f).fontSize(size).widthOfString(part);
  }
  return total;
}

export function drawSingleLine(
  pdf: PdfDoc,
  str: string,
  x: number,
  baseline: number,
  font: 'vr' | 'vb',
  size: number,
  hasRupeeInPrimary: boolean,
  color = '#000000',
): void {
  if (!str) return;
  if (hasRupeeInPrimary || !str.includes('₹')) {
    pdf.font(font).fontSize(size).fillColor(color).text(str, x, baseline, { baseline: 'alphabetic', lineBreak: false });
    return;
  }
  let cursor = x;
  const parts = str.split(/(₹)/g);
  for (const part of parts) {
    if (!part) continue;
    const f = part === '₹' ? (font === 'vb' ? 'ib' : 'ir') : font;
    pdf.font(f).fontSize(size).fillColor(color).text(part, cursor, baseline, { baseline: 'alphabetic', lineBreak: false });
    cursor += pdf.font(f).fontSize(size).widthOfString(part);
  }
}

export function wrapPrintText(
  pdf: PdfDoc,
  text: string,
  width: number,
  font: 'vr' | 'vb',
  size: number,
  hasRupeeInPrimary = true,
): string[] {
  const out: string[] = [];
  for (const para of text.replace(/\r\n?/g, '\n').split('\n')) {
    if (!para.trim()) {
      out.push('');
      continue;
    }
    const words = para.split(/\s+/).filter(Boolean);
    let current = '';
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (measureTextWidth(pdf, next, font, size, hasRupeeInPrimary) <= width || !current) {
        current = next;
      } else {
        out.push(current);
        current = word;
      }
    }
    if (current) out.push(current);
  }
  return out;
}

export interface LetterheadHeaderInput {
  companyName: string;
  companyGstin: string;
  companyPan: string;
  useLetterheadImage: boolean;
  letterheadAddress: string[];
  title: string;
  notice?: string | null;
}

/**
 * Draw the shared Sumesh letterhead + document title banner matching the
 * Returnable Challan and Purchase Order print format.
 * Returns the Y coordinate right below the header divider rule.
 */
export function drawUnifiedHeader(pdf: PdfDoc, h: LetterheadHeaderInput, hasRupeeInPrimary: boolean): number {
  pdf.fillColor('#000000').strokeColor('#000000');

  if (h.useLetterheadImage && existsSync(LETTERHEAD_IMAGE)) {
    pdf.image(LETTERHEAD_IMAGE, PDF_LEFT, 12, { width: PDF_WIDTH, height: 92 });
  } else {
    let size = 18;
    pdf.font('vb').fontSize(size);
    while (size > 11 && pdf.widthOfString(h.companyName) > 340) {
      size -= 1;
      pdf.fontSize(size);
    }
    pdf.fillColor('#000000').text(h.companyName, 24, 24, { width: 340, lineBreak: true, height: 36 });
    drawSingleLine(pdf, `GST NO : ${h.companyGstin}`, 24, 76, 'vb', 8.5, hasRupeeInPrimary);
    drawSingleLine(pdf, `PAN : ${h.companyPan}`, 24, 90, 'vb', 8.5, hasRupeeInPrimary);
    h.letterheadAddress.forEach((line, i) => {
      const w = measureTextWidth(pdf, line, 'vr', 7.5, hasRupeeInPrimary);
      drawSingleLine(pdf, line, PDF_RIGHT - 4 - w, 30 + i * 11, 'vr', 7.5, hasRupeeInPrimary);
    });
  }

  pdf.lineWidth(1).strokeColor('#000000').moveTo(PDF_LEFT, 113.8).lineTo(PDF_RIGHT, 113.8).stroke();

  const titleWidth = measureTextWidth(pdf, h.title, 'vb', 9, hasRupeeInPrimary);
  const titleX = PDF_LEFT + (PDF_WIDTH - titleWidth) / 2;
  drawSingleLine(pdf, h.title, titleX, h.notice ? 127.5 : 132.5, 'vb', 9, hasRupeeInPrimary);

  if (h.notice) {
    const nw = measureTextWidth(pdf, h.notice, 'vb', 6.8, hasRupeeInPrimary);
    const nx = PDF_LEFT + (PDF_WIDTH - nw) / 2;
    drawSingleLine(pdf, h.notice, nx, 140.2, 'vb', 6.8, hasRupeeInPrimary, '#c0392b');
  }

  pdf.lineWidth(1).strokeColor('#000000').moveTo(PDF_LEFT, 147.55).lineTo(PDF_RIGHT, 147.55).stroke();
  return 147.55;
}

export interface PageFooterInput {
  docLabel: string;
  docNo: string;
  docDate: string;
  pageNumber: number;
  totalPages: number;
  letterheadFooter?: string | null;
}

/**
 * Draw the shared page footer matching the PO & Returnable Challan bottom bar:
 * horizontal rule, doc number & date on the left, and "Page X of Y" on the right.
 */
export function drawUnifiedPageFooter(pdf: PdfDoc, f: PageFooterInput, hasRupeeInPrimary: boolean): void {
  const ruleY = 812;
  pdf.lineWidth(1).strokeColor('#000000').moveTo(PDF_LEFT, ruleY).lineTo(PDF_RIGHT, ruleY).stroke();

  const leftLabel = `${f.docLabel} No. & Date : ${f.docNo} - ${f.docDate}`;
  drawSingleLine(pdf, leftLabel, PDF_LEFT + 2, 825.5, 'vr', 7, hasRupeeInPrimary);

  const pageLabel = `Page ${f.pageNumber} of ${f.totalPages}`;
  const pw = measureTextWidth(pdf, pageLabel, 'vr', 7, hasRupeeInPrimary);
  drawSingleLine(pdf, pageLabel, PDF_RIGHT - 4 - pw, 825.5, 'vr', 7, hasRupeeInPrimary);

  if (f.letterheadFooter) {
    const lw = measureTextWidth(pdf, f.letterheadFooter, 'vr', 6.5, hasRupeeInPrimary);
    if (lw < 250) {
      drawSingleLine(pdf, f.letterheadFooter, PDF_LEFT + (PDF_WIDTH - lw) / 2, 825.5, 'vr', 6.5, hasRupeeInPrimary, '#444444');
    }
  }
}

export function drawWatermark(pdf: PdfDoc, mark: string, pageWidth = A4_WIDTH): void {
  pdf
    .save()
    .rotate(-35, { origin: [pageWidth / 2, 420] })
    .font('vb')
    .fontSize(mark.length > 9 ? 56 : 80)
    .fillColor(mark === 'CANCELLED' ? '#f0745f' : '#b9c2ce')
    .opacity(0.25)
    .text(mark, 60, 380, { width: pageWidth - 110, align: 'center', lineBreak: false })
    .restore();
}
