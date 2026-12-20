import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { cleanLeadRows, type LeadRow } from '@sumesh/domain';
import { PrismaService } from '../../prisma/prisma.service.js';
import { DocEngineService } from '../../core/doc-engine.service.js';
import { ExcelService } from '../../core/excel.service.js';
import { MastersService } from '../../masters/masters.service.js';
import { BusinessError } from '../../core/business-error.js';
import type { Ctx } from '../../core/company-context.js';

/** Header names seen in IndiaMART exports / API and in our own template, mapped to lead fields. */
const HEADER_MAP: Record<string, keyof LeadRow> = {
  sender_name: 'name', 'sender name': 'name', name: 'name', 'contact person': 'name', 'buyer name': 'name',
  sender_company: 'company', 'sender company': 'company', company: 'company', 'company name': 'company',
  sender_mobile: 'phone', mobile: 'phone', 'mobile no': 'phone', 'mobile number': 'phone', phone: 'phone', sender_phone: 'phone',
  sender_email: 'email', email: 'email', 'e-mail': 'email', 'email id': 'email',
  sender_city: 'city', city: 'city',
  query_message: 'requirement', message: 'requirement', requirement: 'requirement', enquiry: 'requirement',
  query_product_name: 'requirement', subject: 'requirement', product: 'requirement',
  query_time: 'date', date: 'date', 'enquiry date': 'date',
  unique_query_id: 'ref', 'query id': 'ref', 'enquiry id': 'ref', ref: 'ref',
};

/** Minimal RFC-4180 CSV reader (quotes, escaped quotes, CRLF). */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let q = false;
  const s = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (q) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  const [head, ...body] = rows;
  if (!head) return [];
  const headers = head.map((h) => h.trim());
  return body.slice(0, 5000).map((r) => Object.fromEntries(headers.map((h, i) => [h, (r[i] ?? '').trim()])));
}

export function mapLeadRow(raw: Record<string, string>): LeadRow {
  const out: LeadRow = {};
  for (const [h, v] of Object.entries(raw)) {
    const key = HEADER_MAP[h.replace(/\*$/, '').trim().toLowerCase()];
    if (!key || !v) continue;
    // product name and message both feed the requirement
    out[key] = key === 'requirement' && out.requirement ? `${out.requirement} — ${v}` : v;
  }
  return out;
}

@Injectable()
export class LeadImportService {
  private readonly log = new Logger('LeadImport');
  constructor(
    private readonly prisma: PrismaService,
    private readonly engine: DocEngineService,
    private readonly excel: ExcelService,
    private readonly masters: MastersService,
  ) {}

  async template(ctx: Ctx) {
    this.engine.assertCan(ctx, 'LEAD', 'create');
    return this.excel.workbook<Record<string, string>>('Leads', [
      { header: 'Name*', key: 'n', value: (r) => r.n }, { header: 'Company', key: 'c', value: (r) => r.c },
      { header: 'Mobile*', key: 'm', value: (r) => r.m }, { header: 'Email', key: 'e', value: (r) => r.e },
      { header: 'City', key: 'ci', value: (r) => r.ci }, { header: 'Requirement', key: 'r', value: (r) => r.r },
      { header: 'Enquiry ID', key: 'id', value: (r) => r.id },
    ], [{ n: 'Ramesh Patel', c: 'Patel Transformers', m: '9825012345', e: 'ramesh@example.com', ci: 'Anand', r: '6000 LPH oil filtration machine', id: '' }]);
  }

  private async known(companyId: string) {
    const [leads, customers] = await Promise.all([
      this.prisma.doc.findMany({ where: { companyId, docType: { in: ['LEAD', 'ENQ'] }, status: { not: 'CANCELLED' } }, select: { data: true } }),
      this.prisma.customer.findMany({ select: { phone: true, email: true } }),
    ]);
    const phones: string[] = [];
    const emails: string[] = [];
    const refs = new Set<string>();
    for (const l of leads) {
      const d = (l.data as Record<string, unknown> | null) ?? {};
      if (d.phone) phones.push(String(d.phone));
      if (d.email) emails.push(String(d.email));
      if (d.sourceRef) refs.add(String(d.sourceRef));
    }
    for (const c of customers) { if (c.phone) phones.push(c.phone); if (c.email) emails.push(c.email); }
    return { phones, emails, refs };
  }

  async importFile(ctx: Ctx, buffer: Buffer, fileName: string, opts: { dryRun: boolean; source: string }) {
    const raw = /\.csv$/i.test(fileName) ? parseCsv(buffer.toString('utf8')) : await this.excel.readRows(buffer);
    return this.importRows(ctx, raw.map(mapLeadRow), opts);
  }

  async importRows(ctx: Ctx, rows: LeadRow[], opts: { dryRun: boolean; source: string }) {
    this.engine.assertCan(ctx, 'LEAD', 'create');
    if (!rows.length) throw new BusinessError('The file has no rows. The first row must be the column headings.');
    const known = await this.known(ctx.companyId);
    const byRef = rows.map((r, i) => ({ r, i })).filter(({ r }) => r.ref && known.refs.has(r.ref));
    const fresh = rows.map((r) => (r.ref && known.refs.has(r.ref) ? { ...r, phone: '', email: '' } : r));
    const { ok, skipped } = cleanLeadRows(fresh, known);
    for (const { i } of byRef) {
      const s = skipped.find((x) => x.row === i + 2);
      if (s) s.reason = 'Already imported (same enquiry ID)';
    }
    if (opts.dryRun) return { dryRun: true, total: rows.length, willCreate: ok.length, skipped, preview: ok.slice(0, 20) };
    const created: { row: number; id: string; docNo: string }[] = [];
    for (const r of ok) {
      const doc = await this.engine.create(ctx, 'LEAD', {
        docDate: r.date && /^\d{4}-\d{2}-\d{2}/.test(r.date) ? r.date.slice(0, 10) : undefined,
        fields: {
          source: opts.source, contactName: r.name, phone: r.phone || undefined, email: r.email, companyName: r.company, city: r.city,
          requirement: r.requirement, sourceRef: r.ref,
        },
      });
      created.push({ row: r.row, id: doc.id, docNo: doc.docNo });
    }
    return { dryRun: false, total: rows.length, created: created.length, rows: created, skipped };
  }

  /**
   * IndiaMART "Pull API" (CRM listing). The key is read from INDIAMART_CRM_KEY on the server only.
   * Fetches the last 24 hours and imports through the same duplicate rules.
   */
  async pullIndiaMart(ctx: Ctx, dryRun: boolean) {
    this.engine.assertCan(ctx, 'LEAD', 'create');
    const key = process.env.INDIAMART_CRM_KEY;
    if (!key) throw new BusinessError('IndiaMART is not connected. Set INDIAMART_CRM_KEY on the server (Settings → Integrations note in DEPLOYMENT.md).');
    const base = process.env.INDIAMART_API_URL ?? 'https://mapi.indiamart.com/wservce/crm/crmListing/v2/';
    const end = new Date();
    const start = new Date(end.getTime() - 24 * 3600 * 1000);
    const fmt = (d: Date) => `${String(d.getDate()).padStart(2, '0')}-${d.toLocaleString('en-GB', { month: 'short' })}-${d.getFullYear()}${d.toTimeString().slice(0, 8)}`;
    const url = `${base}?glusr_crm_key=${encodeURIComponent(key)}&start_time=${encodeURIComponent(fmt(start))}&end_time=${encodeURIComponent(fmt(end))}`;
    let body: { STATUS?: string; RESPONSE?: Record<string, string>[]; MESSAGE?: string };
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
      body = (await res.json()) as typeof body;
    } catch (e) {
      this.log.warn(`IndiaMART pull failed: ${(e as Error).message}`);
      throw new BusinessError('Could not reach IndiaMART. Try again later or import their export file.');
    }
    if (body.STATUS !== 'SUCCESS') throw new BusinessError(`IndiaMART said: ${body.MESSAGE ?? body.STATUS ?? 'no data'}`);
    const rows = (body.RESPONSE ?? []).map(mapLeadRow);
    if (!rows.length) return { dryRun, total: 0, created: 0, skipped: [] };
    return this.importRows(ctx, rows, { dryRun, source: 'INDIAMART' });
  }

  /** Create the customer master from a lead and link the lead to it. */
  async createCustomer(ctx: Ctx, leadId: string, allowDuplicate: boolean) {
    const lead = await this.engine.load(this.prisma, ctx, leadId, 'LEAD');
    this.engine.assertCan(ctx, 'LEAD', 'edit');
    if (lead.customerId) throw new BusinessError('This lead is already linked to a customer.');
    const d = (lead.data as Record<string, unknown> | null) ?? {};
    const name = (d.companyName as string) || (d.contactName as string);
    if (!name) throw new BusinessError('The lead has no company or contact name.');
    const cust = await this.masters.create(ctx, 'customers', {
      companyName: name, phone: d.phone ?? undefined, email: d.email ?? undefined, billingCity: d.city ?? undefined,
      gstin: d.gstin || undefined, notes: `Created from lead ${lead.docNo}`,
    }, { allowDuplicate });
    await this.prisma.doc.update({ where: { id: lead.id }, data: { customerId: String(cust.id), partyName: name, data: { ...d, customerCreated: true } as Prisma.InputJsonValue } });
    return { customerId: String(cust.id), code: cust.customerCode, name };
  }
}
