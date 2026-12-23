import { describe, expect, it } from 'vitest';
import { comparePoWithQuotation } from '../src/sales';

const q = [
  { id: 'q1', itemId: 'i1', description: 'Filtration machine', qty: '1', rate: '100000', discountPct: '10', taxRatePct: '18' },
  { id: 'q2', itemId: 'i2', description: 'Filter element', qty: '4', rate: '2500', discountPct: '0', taxRatePct: '18' },
];

describe('customer PO comparison', () => {
  it('matches a PO that follows the quotation after discount', () => {
    const r = comparePoWithQuotation('QTN-1', q, [
      { id: 'p1', sourceLineId: 'q1', itemId: 'i1', description: 'Filtration machine', qty: '1', rate: '90000', discountPct: '0', taxRatePct: '18' },
      { id: 'p2', sourceLineId: 'q2', itemId: 'i2', description: 'Filter element', qty: '4', rate: '2500', taxRatePct: '18' },
    ]);
    expect(r.matched).toBe(true);
  });

  it('reports quantity, rate, tax, missing and extra lines', () => {
    const r = comparePoWithQuotation('QTN-1', q, [
      { id: 'p1', sourceLineId: 'q1', itemId: 'i1', description: 'Filtration machine', qty: '2', rate: '95000', taxRatePct: '12' },
      { id: 'p3', itemId: 'i3', description: 'Transport', qty: '1', rate: '5000', taxRatePct: '18' },
    ]);
    expect(r.matched).toBe(false);
    expect(r.differences.map((d) => d.field).sort()).toEqual(['Missing on PO', 'Not on quotation', 'Quantity', 'Rate', 'Tax'].sort());
  });
});
