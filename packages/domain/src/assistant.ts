import Decimal from 'decimal.js';
import { DOC_TYPES } from './doc-types';
import { DOC_FORMS } from './doc-forms';

/**
 * Rules for the AI assistant (Phase 9). The assistant reads ERP data through tools and may
 * only PROPOSE a draft document; a person clicks "Create draft" to save it, and every later
 * step (submit, approve, send, cancel) stays a human action in the normal screens.
 */

/** Document types the assistant may propose as drafts. Vouchers that move money, and stock or
 * dispatch documents, are left to people. */
export const AI_DRAFTABLE = ['LEAD', 'ENQ', 'QTN', 'SO', 'PI', 'IND', 'RFQ', 'PO', 'RQ', 'ST', 'SQ', 'AMC', 'EXP'] as const;

/** Actions the assistant never performs, whatever it is asked. Shown in its system prompt and enforced by its tool list. */
export const AI_FORBIDDEN = ['submit', 'approve', 'reject', 'cancel', 'close', 'send', 'post', 'delete', 'convert'] as const;

export type ProposalLine = { itemId?: string | null; description?: string; hsn?: string | null; uom?: string | null; qty?: string | number; rate?: string | number; discountPct?: string | number; taxRatePct?: string | number; machineId?: string | null };
export type RawProposal = { type?: string; customerId?: string | null; vendorId?: string | null; docDate?: string; fields?: Record<string, unknown>; lines?: ProposalLine[]; summary?: string };
export type CleanProposal = { type: string; customerId: string | null; vendorId: string | null; docDate?: string; fields: Record<string, unknown>; lines: ProposalLine[]; summary: string };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const decOk = (v: unknown, { min = 0, max }: { min?: number; max?: number } = {}) => {
  if (v === undefined || v === null || v === '') return false;
  try {
    const d = new Decimal(String(v));
    return d.isFinite() && d.gte(min) && (max === undefined || d.lte(max));
  } catch { return false; }
};

/** Check what the assistant proposed against the form of the document type and the user's permissions. Pure. */
export function checkProposal(raw: RawProposal, perms: { can: (module: string, action: string) => boolean }): { ok: true; proposal: CleanProposal } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const type = String(raw.type ?? '').toUpperCase();
  const def = DOC_TYPES[type];
  const form = DOC_FORMS[type];
  if (!def || !form) return { ok: false, errors: [`Unknown document type "${raw.type}".`] };
  if (!(AI_DRAFTABLE as readonly string[]).includes(type)) return { ok: false, errors: [`The assistant cannot draft a ${def.label}; a person creates it in the ${def.label} screen.`] };
  if (!perms.can(def.module, 'create')) return { ok: false, errors: [`You do not have permission to create a ${def.label}.`] };
  if (raw.docDate && !DAY.test(raw.docDate)) errors.push('docDate must be YYYY-MM-DD.');
  if (form.party === 'customer' && !raw.customerId && type !== 'LEAD') errors.push('Pick the customer first (use search_erp to find the customer id).');
  if (form.party === 'vendor' && !raw.vendorId) errors.push('Pick the vendor first (use search_erp to find the vendor id).');
  const fields: Record<string, unknown> = {};
  const known = new Map(form.fields.map((f) => [f.key, f]));
  for (const [k, v] of Object.entries(raw.fields ?? {})) {
    const f = known.get(k);
    if (!f) { errors.push(`"${k}" is not a field of ${def.label}. Fields: ${[...known.keys()].join(', ')}.`); continue; }
    if (f.kind === 'select' && f.options && v !== null && v !== '' && !f.options.some((o) => o.value === v)) { errors.push(`${f.label} must be one of ${f.options.map((o) => o.value).join(', ')}.`); continue; }
    if (f.kind === 'date' && v && !DAY.test(String(v))) { errors.push(`${f.label} must be YYYY-MM-DD.`); continue; }
    fields[k] = v;
  }
  for (const f of form.fields) if (f.required && (fields[f.key] === undefined || fields[f.key] === null || fields[f.key] === '')) errors.push(`${f.label} is required (field "${f.key}").`);
  const lines: ProposalLine[] = [];
  if (form.lines) {
    const rawLines = raw.lines ?? [];
    if (!rawLines.length && type !== 'LEAD' && type !== 'ST') errors.push('Add at least one line.');
    if (rawLines.length > 100) errors.push('At most 100 lines.');
    rawLines.slice(0, 100).forEach((l, i) => {
      const n = i + 1;
      if (!l.itemId && !String(l.description ?? '').trim()) errors.push(`Line ${n}: give an item or a description.`);
      if (!decOk(l.qty ?? 1, { min: 0.001 })) errors.push(`Line ${n}: quantity must be a positive number.`);
      if (!decOk(l.rate ?? 0)) errors.push(`Line ${n}: rate must be zero or more.`);
      if (l.discountPct !== undefined && !decOk(l.discountPct, { max: 100 })) errors.push(`Line ${n}: discount must be 0–100%.`);
      if (form.tax && l.taxRatePct !== undefined && !['0', '0.1', '0.25', '3', '5', '12', '18', '28', '40'].includes(new Decimal(String(l.taxRatePct || 0)).toString())) errors.push(`Line ${n}: GST rate must be a valid slab (0, 5, 12, 18, 28, 40…).`);
      lines.push({
        itemId: l.itemId ?? null, description: String(l.description ?? '').slice(0, 1000), hsn: l.hsn ?? null, uom: l.uom ?? 'NOS',
        qty: String(l.qty ?? 1), rate: String(l.rate ?? 0), discountPct: String(l.discountPct ?? 0), taxRatePct: String(l.taxRatePct ?? (form.tax ? 18 : 0)), machineId: l.machineId ?? null,
      });
    });
  }
  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    proposal: {
      type, customerId: form.party === 'customer' ? raw.customerId ?? null : null, vendorId: form.party === 'vendor' ? raw.vendorId ?? null : null,
      docDate: raw.docDate, fields, lines, summary: String(raw.summary ?? '').slice(0, 500),
    },
  };
}

/** Rough taxable / tax / total of a proposal, for the confirmation card (Decimal, never floats). */
export function proposalTotals(p: { lines: ProposalLine[] }) {
  let taxable = new Decimal(0), tax = new Decimal(0);
  for (const l of p.lines) {
    const t = new Decimal(String(l.qty ?? 1)).mul(String(l.rate ?? 0)).mul(new Decimal(100).sub(String(l.discountPct ?? 0)).div(100));
    taxable = taxable.add(t);
    tax = tax.add(t.mul(String(l.taxRatePct ?? 0)).div(100));
  }
  return { taxable: taxable.toFixed(2), tax: tax.toFixed(2), total: taxable.add(tax).toFixed(2) };
}
