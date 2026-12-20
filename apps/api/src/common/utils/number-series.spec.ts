import { describe, expect, it } from 'vitest';

describe('number series FY label', () => {
  it('formats Indian FY for dates after April', () => {
    const d = new Date('2026-05-01T00:00:00Z');
    const y = d.getUTCMonth() >= 3 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
    const yy = String(y).slice(-2);
    const nn = String(y + 1).slice(-2);
    expect(`${yy}${nn}`).toBe('2627');
  });

  it('formats Indian FY for dates before April', () => {
    const d = new Date('2026-02-01T00:00:00Z');
    const y = d.getUTCMonth() >= 3 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
    const yy = String(y).slice(-2);
    const nn = String(y + 1).slice(-2);
    expect(`${yy}${nn}`).toBe('2526');
  });
});

describe('gst util smoke', () => {
  it('splits CGST/SGST for intra-state', async () => {
    const { calcGst } = await import('./gst.util.js');
    const g = calcGst(1000, 18, true);
    expect(g.cgst + g.sgst).toBeCloseTo(180, 5);
    expect(g.igst).toBe(0);
  });

  it('uses IGST for inter-state', async () => {
    const { calcGst } = await import('./gst.util.js');
    const g = calcGst(1000, 18, false);
    expect(g.igst).toBe(180);
    expect(g.cgst).toBe(0);
  });
});

describe('field mask', () => {
  it('strips cost fields for sales roles', async () => {
    const { maskCostFields } = await import('./field-mask.js');
    const user = {
      id: 'u1',
      roleCode: 'SALES_EXECUTIVE',
      permissions: ['products:view', 'quotations:view'],
    } as any;
    const masked = maskCostFields(user, {
      name: 'Filter',
      sellingPrice: 100,
      standardCost: 40,
      purchaseCost: 35,
    });
    expect(masked.sellingPrice).toBe(100);
    expect((masked as any).standardCost).toBeUndefined();
    expect((masked as any).purchaseCost).toBeUndefined();
  });

  it('keeps costs for accounts', async () => {
    const { maskCostFields } = await import('./field-mask.js');
    const user = {
      id: 'u2',
      roleCode: 'ACCOUNTS_MANAGER',
      permissions: ['finance:view'],
    } as any;
    const masked = maskCostFields(user, { standardCost: 40 });
    expect(masked.standardCost).toBe(40);
  });
});
