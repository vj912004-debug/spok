import { describe, expect, it } from 'vitest';
import { amcBillingPlan, amcRenewal, amcVisitPlan, coverApprovalReason, coverageOn, oilVerdict } from '../src';

describe('warranty / AMC check', () => {
  const amcs = [{ docNo: 'SP/AMC/26-27/0001', from: '2027-04-15', to: '2028-04-14' }];
  it('warranty first, then AMC, else none', () => {
    expect(coverageOn({ warrantyEnd: '2027-04-14', amcs, date: '2027-04-14' }).kind).toBe('WARRANTY');
    const a = coverageOn({ warrantyEnd: '2027-04-14', amcs, date: '2027-04-15' });
    expect(a.kind).toBe('AMC');
    expect(a.ref).toBe('SP/AMC/26-27/0001');
    expect(coverageOn({ warrantyEnd: '2027-04-14', amcs, date: '2028-05-01' }).label).toMatch(/Warranty ended 14-04-2027/);
  });
  it('chargeable work under cover needs approval; free work does not', () => {
    const w = coverageOn({ warrantyEnd: '2027-04-14', date: '2026-12-20' });
    expect(coverApprovalReason(w, '5900')).toMatch(/under warranty until 14-04-2027/);
    expect(coverApprovalReason(w, 0)).toBeNull();
    expect(coverApprovalReason(coverageOn({ date: '2026-12-20' }), '5900')).toBeNull();
  });
});

describe('oil test verdict', () => {
  const limits = { bdvMinKv: 60, ppmMax: 15, acidityMax: '0.2', iftMin: 22 };
  it('judges after-treatment readings and shows the improvement', () => {
    const v = oilVerdict({ bdv: 28, ppm: 42 }, { bdv: 72, ppm: 9 }, limits);
    expect(v.pass).toBe(true);
    expect(v.checks[0]!.change).toBe('157%');
  });
  it('fails on moisture, ignores readings not taken', () => {
    const v = oilVerdict({ bdv: 28, ppm: 42 }, { bdv: 65, ppm: 18 }, limits);
    expect(v.pass).toBe(false);
    expect(v.summary).toMatch(/Moisture 18 PPM \(needs ≤ 15 PPM\)/);
    expect(v.checks.find((c) => c.key === 'acidity')!.ok).toBeNull();
    expect(oilVerdict({}, {}, limits).pass).toBeNull();
  });
});

describe('AMC plans', () => {
  it('visits spread over the year', () => {
    expect(amcVisitPlan('2026-04-01', '2027-03-31', 4)).toEqual(['2026-05-16', '2026-08-16', '2026-11-15', '2027-02-14']);
    expect(amcVisitPlan('2026-04-01', '2027-03-31', 2)).toHaveLength(2);
    expect(() => amcVisitPlan('2026-04-01', '2027-03-31', 0)).toThrow();
  });
  it('quarterly billing in four parts, rounding on the last', () => {
    const p = amcBillingPlan('2026-04-01', '2027-03-31', 'QUARTERLY', '100000');
    expect(p.map((x) => [x.from, x.to, x.amount])).toEqual([
      ['2026-04-01', '2026-06-30', '25000.00'], ['2026-07-01', '2026-09-30', '25000.00'], ['2026-10-01', '2026-12-31', '25000.00'], ['2027-01-01', '2027-03-31', '25000.00'],
    ]);
    const h = amcBillingPlan('2026-04-01', '2027-03-31', 'HALF_YEARLY', '100000.01');
    expect(h.map((x) => x.amount)).toEqual(['50000.01', '50000.00']);
    expect(amcBillingPlan('2026-04-01', '2027-03-31', 'UPFRONT', '100000')).toHaveLength(1);
  });
  it('renewal notice inside the notice window', () => {
    expect(amcRenewal('2027-01-10', '2026-12-20', 30)).toEqual({ daysLeft: 21, due: true, expired: false });
    expect(amcRenewal('2027-03-10', '2026-12-20', 30).due).toBe(false);
    expect(amcRenewal('2026-12-01', '2026-12-20', 30).expired).toBe(true);
  });
});
