import { describe, expect, it } from 'vitest';
import { explodeBom, grnSplit, itc04Period, jobWorkStatus, mrpShortages, normaliseBillNo, rankQuotes, reorderSuggestions, threeWayMatch } from '../src';

const tol = { qtyPct: 0, ratePct: 1, amount: 100 };

describe('3-way match', () => {
  it('passes when bill = GRN accepted and PO rate', () => {
    const r = threeWayMatch([{ lineId: 'a', description: 'Pump', billQty: 2, billRate: '15000', poQty: 2, poRate: '15000', grnAccepted: 2 }], tol);
    expect(r.ok).toBe(true);
    expect(r.summary).toBe('PO, GRN and bill match.');
  });
  it('rate within tolerance passes, above fails', () => {
    expect(threeWayMatch([{ lineId: 'a', description: 'x', billQty: 1, billRate: '1010', poRate: '1000', grnAccepted: 1 }], tol).ok).toBe(true);
    const r = threeWayMatch([{ lineId: 'a', description: 'x', billQty: 10, billRate: '1050', poRate: '1000', grnAccepted: 10 }], tol);
    expect(r.ok).toBe(false);
    expect(r.amountOver).toBe('500.00');
    expect(r.lines[0]!.issues[0]).toMatch(/5% above PO rate/);
  });
  it('billing more than accepted fails (counting earlier bills)', () => {
    const r = threeWayMatch([{ lineId: 'a', description: 'x', billQty: 3, billRate: '1000', poRate: '1000', grnAccepted: 5, billedBefore: 3 }], tol);
    expect(r.ok).toBe(false);
    expect(r.lines[0]!.qtyOver).toBe('1.000');
  });
  it('small excess inside the amount tolerance is accepted', () => {
    const r = threeWayMatch([{ lineId: 'a', description: 'x', billQty: 1, billRate: '1050', poRate: '1000', grnAccepted: 1 }], tol);
    expect(r.ok).toBe(true);
    expect(r.summary).toMatch(/within ₹100.00/);
  });
  it('unlinked lines never pass', () => {
    expect(threeWayMatch([{ lineId: 'a', description: 'x', billQty: 1, billRate: '1' }], { ...tol, amount: 1e9 }).ok).toBe(false);
  });
  it('quantity tolerance', () => {
    expect(threeWayMatch([{ lineId: 'a', description: 'x', billQty: '102', billRate: '1', poRate: '1', grnAccepted: 100 }], { qtyPct: 2, ratePct: 0, amount: 0 }).ok).toBe(true);
  });
});

describe('BOM and MRP', () => {
  it('explodes with wastage and merges items', () => {
    const r = explodeBom([{ itemId: 'p', description: 'Pump', qty: 1 }, { itemId: 'h', description: 'Heater 6kW', qty: 6, wastagePct: 0 }, { itemId: 'p', description: 'Pump', qty: 1 }, { itemId: 's', description: 'SS pipe (m)', qty: '12.5', wastagePct: 4 }], 2);
    expect(r.find((x) => x.itemId === 'p')!.qty).toBe('4.000');
    expect(r.find((x) => x.itemId === 's')!.qty).toBe('26.000');
    expect(() => explodeBom([], 0)).toThrow();
  });
  it('nets stock, PO and indents', () => {
    const r = mrpShortages({ p: 4, h: 12, s: '26' }, { p: { onHand: 5, reserved: 2 }, h: { onHand: 2, onOrder: 6 }, s: { onHand: 30 } });
    expect(r).toEqual([
      { itemId: 'p', required: '4.000', free: '3.000', onOrder: '0.000', indented: '0.000', shortage: '1.000' },
      { itemId: 'h', required: '12.000', free: '2.000', onOrder: '6.000', indented: '0.000', shortage: '4.000' },
    ]);
  });
  it('reorder suggestions', () => {
    const r = reorderSuggestions([{ itemId: 'a', onHand: 3, reorderLevel: 5, reorderQty: 10 }, { itemId: 'b', onHand: 9, reorderLevel: 5 }, { itemId: 'c', onHand: 1, onOrder: 1, reorderLevel: 4, maxStock: 20 }]);
    expect(r).toEqual([{ itemId: 'a', projected: '3.000', suggest: '10.000' }, { itemId: 'c', projected: '2.000', suggest: '18.000' }]);
  });
});

describe('vendors, GRN, job work', () => {
  it('ranks by landed rate, then lead time inside 1%', () => {
    const r = rankQuotes([{ vendorId: 'A', rate: 1000, leadDays: 20 }, { vendorId: 'B', rate: 1005, leadDays: 7 }, { vendorId: 'C', rate: 950, freight: 80 }, { vendorId: 'D', rate: 0 }]);
    expect(r.map((x) => x.vendorId)).toEqual(['B', 'A', 'C']);
  });
  it('GRN split', () => {
    expect(grnSplit(10, null, 2)).toEqual({ accepted: '8.000', rejected: '2.000' });
    expect(() => grnSplit(10, 9, 2)).toThrow(/must equal/);
  });
  it('ITC-04 one-year rule', () => {
    expect(jobWorkStatus('2025-11-01', 10, 4, '2026-12-20').state).toBe('DEEMED_SUPPLY');
    expect(jobWorkStatus('2026-01-01', 10, 4, '2026-12-20').state).toBe('DUE_SOON');
    expect(jobWorkStatus('2026-12-01', 10, 10, '2026-12-20').state).toBe('RETURNED');
    expect(jobWorkStatus('2025-11-01', 10, 4, '2026-12-20', true).state).toBe('OPEN');
    expect(itc04Period('2026-27', 'q4')).toEqual({ from: '2027-01-01', to: '2027-03-31' });
  });
  it('bill numbers compare loosely', () => {
    expect(normaliseBillNo('inv/26-27/ 045')).toBe(normaliseBillNo('INV 2627045'));
  });
});
