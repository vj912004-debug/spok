import { describe, expect, it } from 'vitest';
import { checkProposal, proposalTotals } from '../src/assistant';

const all = { can: () => true };
const none = { can: () => false };

describe('assistant draft proposals', () => {
  it('accepts a valid quotation and fills line defaults', () => {
    const r = checkProposal({ type: 'qtn', customerId: 'c1', fields: { kind: 'NEW', subject: 'OFM' }, lines: [{ description: 'Oil filtration machine 6000 LPH', qty: 1, rate: '1850000' }] }, all);
    expect(r.ok).toBe(true);
    if (r.ok) { expect(r.proposal.type).toBe('QTN'); expect(r.proposal.lines[0]!.taxRatePct).toBe('18'); expect(r.proposal.lines[0]!.qty).toBe('1'); }
  });
  it('refuses money vouchers and dispatch documents', () => {
    for (const t of ['RCPT', 'PAY', 'JV', 'TI', 'DC']) { const r = checkProposal({ type: t, customerId: 'c1' }, all); expect(r.ok).toBe(false); }
  });
  it('respects the user permission', () => {
    const r = checkProposal({ type: 'QTN', customerId: 'c1', lines: [{ description: 'x', qty: 1, rate: 1 }] }, none);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors[0]).toMatch(/permission/);
  });
  it('lists every problem: party, unknown field, bad option, bad line', () => {
    const r = checkProposal({ type: 'QTN', fields: { colour: 'red', kind: 'BOAT' }, lines: [{ qty: -1, rate: 'abc', taxRatePct: 7 }] }, all);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      const t = r.errors.join(' | ');
      expect(t).toMatch(/customer/); expect(t).toMatch(/"colour" is not a field/); expect(t).toMatch(/must be one of/);
      expect(t).toMatch(/quantity/); expect(t).toMatch(/rate/); expect(t).toMatch(/GST rate/); expect(t).toMatch(/item or a description/);
    }
  });
  it('totals with Decimal', () => {
    expect(proposalTotals({ lines: [{ qty: '3', rate: '0.10', taxRatePct: '18' }, { qty: 2, rate: '1000', discountPct: '10', taxRatePct: '18' }] })).toEqual({ taxable: '1800.30', tax: '324.05', total: '2124.35' });
  });
});
