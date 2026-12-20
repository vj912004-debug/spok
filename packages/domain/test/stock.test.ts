import { describe, expect, it } from 'vitest';
import { applyStockMove, freeStock } from '../src/stock';

describe('stock validation (weighted average)', () => {
  it('receipt adds value at its rate', () => {
    const r = applyStockMove({ qty: 10, value: 1000 }, 10, 120, false);
    expect(r).toMatchObject({ ok: true, qty: '20.000', value: '2200.00' });
  });
  it('issue leaves at the moving average', () => {
    const r = applyStockMove({ qty: 20, value: 2200 }, -5, undefined, false);
    expect(r).toMatchObject({ ok: true, qty: '15.000', rate: '110.00', value: '1650.00' });
  });
  it('refuses to go negative unless allowed', () => {
    const r = applyStockMove({ qty: 2, value: 200 }, -3, undefined, false);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/2 available, 3 needed/);
    expect(applyStockMove({ qty: 2, value: 200 }, -3, undefined, true).ok).toBe(true);
  });
  it('issuing everything clears the value', () => {
    expect(applyStockMove({ qty: 3, value: 100 }, -3, undefined, false)).toMatchObject({ qty: '0.000', value: '0.00' });
  });
  it('free stock after reservations', () => {
    expect(freeStock(10, 4)).toBe('6.000');
    expect(freeStock(3, 5)).toBe('0.000');
  });
});
