import { DomainError } from './errors';
/**
 * Document numbers: one series per company (GSTIN) × document type × financial year.
 * Default pattern "{CO}/{PREFIX}/{FY}/{SEQ}" gives e.g. "SP/TI/26-27/0001".
 */
export const DEFAULT_SERIES_PATTERN = '{CO}/{PREFIX}/{FY}/{SEQ}';

export type DocNoParts = {
  /** company short code, e.g. "SP" */
  company?: string | null;
  prefix: string;
  fy: string;
  seq: number;
  padding?: number;
};

export function formatDocNo(pattern: string, parts: DocNoParts): string {
  if (!Number.isInteger(parts.seq) || parts.seq < 1) {
    throw new DomainError(`Sequence must be a positive whole number, got ${parts.seq}.`);
  }
  const seq = String(parts.seq).padStart(parts.padding ?? 4, '0');
  const out = pattern
    .replaceAll('{CO}', parts.company ?? '')
    .replaceAll('{PREFIX}', parts.prefix)
    .replaceAll('{FY}', parts.fy)
    .replaceAll('{SEQ}', seq);
  // collapse separators left by an empty token, and trim them at the ends
  return out.replace(/([/-])\1+/g, '$1').replace(/^[/-]+|[/-]+$/g, '');
}

/** "SP/QTN/26-27/0045" + revision 2 → "SP/QTN/26-27/0045-R2" */
export function withRevision(docNo: string, revision: number): string {
  return revision > 0 ? `${docNo}-R${revision}` : docNo;
}

/** Checks a pattern before it is saved. Returns an error message or null. */
export function validatePattern(pattern: string): string | null {
  if (!pattern.includes('{SEQ}')) return 'The pattern must contain {SEQ}.';
  const unknown = pattern.match(/\{[A-Z]+\}/g)?.filter((t) => !['{CO}', '{PREFIX}', '{FY}', '{SEQ}'].includes(t));
  if (unknown?.length) return `Unknown token ${unknown[0]}. Use {CO}, {PREFIX}, {FY} and {SEQ}.`;
  return null;
}
