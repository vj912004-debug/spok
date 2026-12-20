import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const PDFDocument = require('pdfkit') as typeof import('pdfkit');

export type PdfTemplateHeader = {
  code?: string;
  name?: string;
  subject?: string | null;
  body?: string | null;
};

export type PdfApprovalBlock = {
  status?: string;
  approvedBy?: string | null;
  approvedAt?: string | Date | null;
  preparedBy?: string | null;
};

/** Feature 044: Resolve customer-specific DocumentTemplate override if configured. */
export async function resolveCustomerPdfTemplate(
  prisma: { companySetting: { findUnique: Function }; documentTemplate: { findUnique: Function } },
  customerId: string | null | undefined,
  moduleName: string,
): Promise<PdfTemplateHeader | null> {
  if (!customerId) return null;
  const row = await prisma.companySetting.findUnique({ where: { key: 'customer_template_overrides' } }).catch(() => null);
  let map: Record<string, Record<string, string>> = {};
  try {
    map = row?.value ? (JSON.parse(String(row.value)) as Record<string, Record<string, string>>) : {};
  } catch {
    map = {};
  }
  const code = map[customerId]?.[moduleName];
  if (!code) return null;
  const tpl = await prisma.documentTemplate.findUnique({ where: { code } }).catch(() => null);
  if (!tpl) return null;
  return { code: tpl.code, name: tpl.name, subject: tpl.subject, body: tpl.body };
}

export async function buildSimplePdf(opts: {
  title: string;
  subtitle?: string;
  lines: Array<[string, string]>;
  table?: { headers: string[]; rows: string[][] };
  footer?: string;
  templateHeader?: PdfTemplateHeader | null;
  approvalBlock?: PdfApprovalBlock | null;
}): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks: Buffer[] = [];
    doc.on('data', (c) => chunks.push(c as Buffer));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fillColor('#123a6d').fontSize(18).text('Sumesh Petroleum Pvt. Ltd.', { align: 'left' });
    doc.fillColor('#5b677a').fontSize(10).text('Vadodara, Gujarat, India');
    if (opts.templateHeader?.name) {
      doc.fillColor('#123a6d').fontSize(9).text(
        `Customer Template: ${opts.templateHeader.name}${opts.templateHeader.subject ? ` — ${opts.templateHeader.subject}` : ''}`,
      );
    }
    doc.moveDown();
    doc.fillColor('#1a2332').fontSize(14).text(opts.title);
    if (opts.subtitle) doc.fontSize(10).fillColor('#5b677a').text(opts.subtitle);
    doc.moveDown();

    doc.fillColor('#1a2332').fontSize(10);
    for (const [k, v] of opts.lines) {
      doc.text(`${k}: ${v}`);
    }

    if (opts.table?.rows.length) {
      doc.moveDown();
      doc.fontSize(10).text(opts.table.headers.join(' | '));
      doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#d7dee8').stroke();
      doc.moveDown(0.5);
      for (const row of opts.table.rows) {
        doc.text(row.join(' | '));
      }
    }

    if (opts.templateHeader?.body) {
      doc.moveDown();
      doc.fontSize(9).fillColor('#1a2332').text(opts.templateHeader.body);
    }

    if (opts.approvalBlock) {
      doc.moveDown(1.5);
      const boxTop = doc.y;
      doc.rect(50, boxTop, 495, 56).strokeColor('#cbd5e1').stroke();
      doc.fontSize(9).fillColor('#123a6d').text('AUTHORISED APPROVAL & DIGITAL SIGN-OFF', 60, boxTop + 8);
      const atStr = opts.approvalBlock.approvedAt
        ? new Date(opts.approvalBlock.approvedAt).toLocaleString('en-IN')
        : 'Pending / System Recorded';
      doc.fontSize(8).fillColor('#1a2332').text(
        `Status: ${opts.approvalBlock.status || 'RECORDED'}   |   Approved / Verified By: ${opts.approvalBlock.approvedBy || opts.approvalBlock.preparedBy || 'Authorised Signatory'}`,
        60,
        boxTop + 23,
      );
      doc.fillColor('#5b677a').text(`Timestamp: ${atStr}   |   For Sumesh Petroleum Pvt. Ltd.`, 60, boxTop + 37);
      doc.y = boxTop + 64;
    }

    if (opts.footer) {
      doc.moveDown();
      doc.fontSize(9).fillColor('#5b677a').text(opts.footer);
    }

    doc.end();
  });
}
