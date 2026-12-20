import Decimal from 'decimal.js';
import { DOC_FORMS } from './doc-forms';
import { DOC_TYPES } from './doc-types';

/**
 * Phase 10 — data migration. Pure parsing for the import tools: CSV text, dates in the formats
 * Indian offices use, opening stock, opening receivables / payables, and open documents
 * (orders, rental agreements, AMC contracts) given one row per line and grouped by a reference.
 */

export type Row = Record<string, string>;
export type RowError = { row: number; errors: string[] };

/** RFC 4180 CSV (quoted fields, doubled quotes, CRLF), first line = headers. */
export function parseCsv(text: string, max = 5000): Row[] {
  const src = text.replace(/^\uFEFF/, '');
  const records: string[][] = [];
  let field = '', rec: string[] = [], q = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    if (q) {
      if (c === '"') { if (src[i + 1] === '"') { field += '"'; i++; } else q = false; } else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { rec.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      rec.push(field); field = '';
      records.push(rec); rec = [];
    } else field += c;
  }
  if (field || rec.length) { rec.push(field); records.push(rec); }
  const [head, ...body] = records;
  if (!head) return [];
  const headers = head.map((h) => h.trim());
  const rows: Row[] = [];
  for (const r of body) {
    if (rows.length >= max) break;
    if (!r.some((v) => v.trim())) continue;
    const o: Row = {};
    headers.forEach((h, i) => { if (h) o[h] = (r[i] ?? '').trim(); });
    rows.push(o);
  }
  return rows;
}

/** Look a column up by any of its names, ignoring case, spaces, a trailing * and punctuation. */
/** Header key: hints in (brackets) and the required-field star do not count. */
export const norm = (s: string) => s.toLowerCase().replace(/\([^)]*\)/g, '').replace(/\*/g, '').replace(/[^a-z0-9]/g, '');
export function col(row: Row, ...names: string[]): string {
  const want = names.map(norm);
  for (const [k, v] of Object.entries(row)) if (want.includes(norm(k))) return (v ?? '').trim();
  return '';
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const pad = (n: number) => String(n).padStart(2, '0');
const valid = (y: number, m: number, d: number) => {
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? `${y}-${pad(m)}-${pad(d)}` : null;
};

/** DD-MM-YYYY, DD/MM/YYYY, DD.MM.YYYY, YYYY-MM-DD, 05-Apr-2026, an Excel serial number, or a JS date string → YYYY-MM-DD. Day first, as in India. */
export function parseImportDate(v: string): string | null {
  const s = (v ?? '').trim();
  if (!s) return null;
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return valid(+m[1]!, +m[2]!, +m[3]!);
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/.exec(s);
  if (m) { const y = +m[3]! < 100 ? 2000 + +m[3]! : +m[3]!; return valid(y, +m[2]!, +m[1]!); }
  m = /^(\d{1,2})[-/ ]([A-Za-z]{3})[A-Za-z]*[-/ ](\d{4})$/.exec(s);
  if (m) { const mo = MONTHS.indexOf(m[2]!.toLowerCase()) + 1; return mo ? valid(+m[3]!, mo, +m[1]!) : null; }
  if (/^\d{5}(\.\d+)?$/.test(s)) { // Excel serial (days since 1899-12-30)
    const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(+s) * 86400000);
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  }
  if (/[A-Za-z]{3} [A-Za-z]{3} \d{1,2} \d{4}/.test(s)) { // what a spreadsheet cell's text can look like for a date cell
    const d = new Date(s);
    if (!Number.isNaN(d.getTime())) return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  return null;
}

/** "1,25,000.50", "₹ 1,25,000", "(500)" → Decimal string; null when not a number. */
export function parseAmount(v: string): string | null {
  let s = (v ?? '').trim().replace(/[₹,\s]/g, '').replace(/^Rs\.?/i, '');
  if (!s) return null;
  let neg = false;
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
  if (/(Dr|Cr)$/i.test(s)) { neg = /Cr$/i.test(s); s = s.slice(0, -2); }
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  const d = new Decimal(s);
  return (neg ? d.neg() : d).toString();
}

// ── opening stock ─────────────────────────────────────────────────────────
export const OPENING_STOCK_COLUMNS = ['Item code *', 'Store *', 'Quantity *', 'Rate *', 'Batch no.', 'Serial no.'];
export type OpeningStock = { row: number; item: string; store: string; qty: string; rate: string; batchNo: string | null; serialNo: string | null };
export function parseOpeningStock(rows: Row[]): { ok: OpeningStock[]; bad: RowError[] } {
  const ok: OpeningStock[] = [], bad: RowError[] = [];
  const serials = new Set<string>();
  rows.forEach((r, i) => {
    const row = i + 2, errors: string[] = [];
    const item = col(r, 'Item code', 'item', 'code', 'product code'), store = col(r, 'Store', 'warehouse', 'location');
    const qty = parseAmount(col(r, 'Quantity', 'qty')), rate = parseAmount(col(r, 'Rate', 'cost', 'unit cost'));
    const serial = col(r, 'Serial no.', 'serial') || null;
    if (!item) errors.push('Item code is required.');
    if (!store) errors.push('Store is required.');
    if (qty === null || new Decimal(qty).lte(0)) errors.push('Quantity must be more than 0.');
    if (rate === null || new Decimal(rate).lt(0)) errors.push('Rate must be 0 or more.');
    if (serial) {
      if (qty !== null && !new Decimal(qty).eq(1)) errors.push('A serial-numbered row must have quantity 1.');
      if (serials.has(serial)) errors.push(`Serial ${serial} appears twice.`);
      serials.add(serial);
    }
    if (errors.length) bad.push({ row, errors });
    else ok.push({ row, item, store, qty: qty!, rate: rate!, batchNo: col(r, 'Batch no.', 'batch') || null, serialNo: serial });
  });
  return { ok, bad };
}

// ── opening receivables / payables ────────────────────────────────────────
export const OPENING_BALANCE_COLUMNS = ['Party type * (CUSTOMER / VENDOR)', 'Party code or GSTIN *', 'Bill no. *', 'Bill date *', 'Due date', 'Amount outstanding *'];
export type OpeningBalance = { row: number; partyType: 'CUSTOMER' | 'VENDOR'; party: string; billNo: string; billDate: string; dueDate: string | null; amount: string };
export function parseOpeningBalances(rows: Row[], cutOver: string): { ok: OpeningBalance[]; bad: RowError[] } {
  const ok: OpeningBalance[] = [], bad: RowError[] = [];
  const seen = new Set<string>();
  rows.forEach((r, i) => {
    const row = i + 2, errors: string[] = [];
    const t = col(r, 'Party type', 'type').toUpperCase();
    const partyType = t.startsWith('C') || t === 'DEBTOR' ? 'CUSTOMER' : t.startsWith('V') || t.startsWith('S') || t === 'CREDITOR' ? 'VENDOR' : null;
    const party = col(r, 'Party code or GSTIN', 'party code', 'party', 'gstin', 'customer code', 'vendor code');
    const billNo = col(r, 'Bill no.', 'invoice no', 'bill no', 'ref', 'reference');
    const billDate = parseImportDate(col(r, 'Bill date', 'invoice date', 'date'));
    const dueRaw = col(r, 'Due date', 'due');
    const dueDate = dueRaw ? parseImportDate(dueRaw) : null;
    const amount = parseAmount(col(r, 'Amount outstanding', 'amount', 'balance', 'outstanding'));
    if (!partyType) errors.push('Party type must be CUSTOMER or VENDOR.');
    if (!party) errors.push('Party code or GSTIN is required.');
    if (!billNo) errors.push('Bill no. is required.');
    if (!billDate) errors.push('Bill date must be a date (DD-MM-YYYY).');
    else if (billDate > cutOver) errors.push(`Bill date is after the cut-over date ${cutOver}; enter it as a normal document instead.`);
    if (dueRaw && !dueDate) errors.push('Due date must be a date (DD-MM-YYYY).');
    if (amount === null || new Decimal(amount).lte(0)) errors.push('Amount outstanding must be more than 0 (enter advances as receipts / payments).');
    const key = `${partyType}|${party}|${billNo}`.toLowerCase();
    if (seen.has(key)) errors.push(`Bill ${billNo} of ${party} appears twice.`);
    seen.add(key);
    if (errors.length) bad.push({ row, errors });
    else ok.push({ row, partyType: partyType!, party, billNo, billDate: billDate!, dueDate, amount: amount! });
  });
  return { ok, bad };
}

// ── open documents (one row per line, grouped by reference) ───────────────
export const DOC_IMPORT_TYPES = ['SO', 'PO', 'RA', 'AMC', 'QTN', 'ENQ', 'LEAD'] as const;
export const DOC_LINE_COLUMNS = ['Item code', 'Description', 'Quantity', 'Rate', 'Discount %', 'GST %', 'UOM', 'HSN/SAC', 'Machine serial'];

/** Template headers for a document type: reference, date, party, every header field, then the line columns. */
export function docImportColumns(type: string): string[] {
  const form = DOC_FORMS[type];
  if (!form) return [];
  const party = form.party === 'vendor' ? ['Vendor code or GSTIN *'] : form.party === 'customer' ? ['Customer code or GSTIN *'] : [];
  const header = form.fields.filter((f) => f.kind !== 'site').map((f) => `${f.label}${f.required ? ' *' : ''} [${f.key}]`);
  return ['Reference *', 'Date *', ...party, ...header, ...(form.lines ? DOC_LINE_COLUMNS : [])];
}

export type DocImportLine = { item: string | null; description: string; qty: string; rate: string; discountPct: string; taxRatePct: string; uom: string | null; hsn: string | null; machine: string | null };
export type DocImport = { ref: string; rows: number[]; date: string; party: string | null; fields: Record<string, string>; refs: Record<string, string>; lines: DocImportLine[] };

/** Group rows by Reference; header values come from the first row of each group. Select fields accept the value or its label. */
export function groupDocRows(type: string, rows: Row[]): { docs: DocImport[]; bad: RowError[] } {
  const form = DOC_FORMS[type];
  const def = DOC_TYPES[type];
  if (!form || !def) return { docs: [], bad: [{ row: 0, errors: [`Unknown document type ${type}.`] }] };
  const bad: RowError[] = [];
  const groups = new Map<string, { first: Row; items: { row: number; r: Row }[] }>();
  rows.forEach((r, i) => {
    const ref = col(r, 'Reference', 'ref', 'ref no');
    if (!ref) { bad.push({ row: i + 2, errors: ['Reference is required (rows with the same reference become one document).'] }); return; }
    const g = groups.get(ref) ?? { first: r, items: [] };
    g.items.push({ row: i + 2, r });
    groups.set(ref, g);
  });
  const docs: DocImport[] = [];
  for (const [ref, g] of groups) {
    const errors: string[] = [];
    const first = g.first;
    const date = parseImportDate(col(first, 'Date', 'doc date'));
    if (!date) errors.push('Date must be a date (DD-MM-YYYY).');
    const party = form.party === 'none' ? null : col(first, `${form.party === 'vendor' ? 'Vendor' : 'Customer'} code or GSTIN`, form.party, `${form.party} code`, 'party', 'gstin') || null;
    if (form.party !== 'none' && !party && type !== 'LEAD') errors.push(`${form.party === 'vendor' ? 'Vendor' : 'Customer'} code or GSTIN is required.`);
    const fields: Record<string, string> = {}, refs: Record<string, string> = {};
    for (const f of form.fields) {
      if (f.kind === 'site') continue;
      const v = col(first, `${f.label} [${f.key}]`, f.key, f.label);
      if (!v) { if (f.required) errors.push(`${f.label} is required.`); continue; }
      if (f.kind === 'select') {
        const o = f.options?.find((x) => x.value.toLowerCase() === v.toLowerCase() || x.label.toLowerCase() === v.toLowerCase());
        if (!o) { errors.push(`${f.label} must be one of ${f.options?.map((x) => x.label).join(', ')}.`); continue; }
        fields[f.key] = o.value;
      } else if (f.kind === 'date') {
        const d = parseImportDate(v);
        if (!d) { errors.push(`${f.label} must be a date (DD-MM-YYYY).`); continue; }
        fields[f.key] = d;
      } else if (f.kind === 'number' || f.kind === 'money') {
        const a = parseAmount(v);
        if (a === null) { errors.push(`${f.label} must be a number.`); continue; }
        fields[f.key] = a;
      } else if (['machine', 'warehouse', 'customer', 'vendor', 'item', 'user', 'employee'].includes(f.kind)) refs[f.key] = `${f.kind}:${v}`;
      else fields[f.key] = v;
    }
    const lines: DocImportLine[] = [];
    if (form.lines) {
      for (const { row, r } of g.items) {
        const item = col(r, 'Item code', 'item') || null, description = col(r, 'Description', 'desc'), machine = col(r, 'Machine serial', 'machine', 'serial') || null;
        if (!item && !description && !machine) continue;
        const qty = parseAmount(col(r, 'Quantity', 'qty') || '1'), rate = parseAmount(col(r, 'Rate', 'price') || '0');
        const disc = parseAmount(col(r, 'Discount %', 'discount') || '0'), gst = parseAmount(col(r, 'GST %', 'gst', 'tax %') || (form.tax ? '18' : '0'));
        if (qty === null || new Decimal(qty).lte(0)) errors.push(`Row ${row}: quantity must be more than 0.`);
        if (rate === null || new Decimal(rate).lt(0)) errors.push(`Row ${row}: rate must be 0 or more.`);
        if (disc === null || new Decimal(disc).lt(0) || new Decimal(disc).gt(100)) errors.push(`Row ${row}: discount must be 0–100.`);
        if (gst === null) errors.push(`Row ${row}: GST % must be a number.`);
        lines.push({ item, description, qty: qty ?? '0', rate: rate ?? '0', discountPct: disc ?? '0', taxRatePct: gst ?? '0', uom: col(r, 'UOM', 'unit') || null, hsn: col(r, 'HSN/SAC', 'hsn', 'sac') || null, machine });
      }
      if (!lines.length && !['LEAD', 'ENQ'].includes(type)) errors.push('Add at least one line (item code, description or machine serial).');
    }
    if (errors.length) bad.push({ row: g.items[0]!.row, errors: errors.map((e) => `${ref}: ${e}`) });
    else docs.push({ ref, rows: g.items.map((x) => x.row), date: date!, party, fields, refs, lines });
  }
  return { docs, bad };
}
