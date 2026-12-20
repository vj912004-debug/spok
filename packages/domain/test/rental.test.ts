import { describe, expect, it } from 'vitest';
import { cycleOf, dayRate, depositEntryIssue, depositHeld, minimumTopUpDays, periodsDue, rangesOverlap, rentCharge, rentalDispatchIssue } from '../src';

describe('rent auto-billing periods', () => {
  it('calendar months: first part-month, then whole months, billed after they end', () => {
    const p = periodsDue({ start: '2026-10-12', cycle: 'MONTH_END', asOf: '2026-12-20' });
    expect(p.map((x) => [x.from, x.to])).toEqual([['2026-10-12', '2026-10-31'], ['2026-11-01', '2026-11-30']]);
    expect(p[0]!.days).toBe(20);
    expect(p[0]!.cycleDays).toBe(31);
  });
  it('continues from what is already billed and stops at the return date', () => {
    const p = periodsDue({ start: '2026-10-12', cycle: 'MONTH_END', billedUpTo: '2026-11-30', returnDate: '2026-12-10', asOf: '2026-12-20' });
    expect(p).toEqual([{ from: '2026-12-01', to: '2026-12-10', days: 10, cycleDays: 31, final: true }]);
    expect(periodsDue({ start: '2026-10-12', cycle: 'MONTH_END', billedUpTo: '2026-12-10', returnDate: '2026-12-10', asOf: '2027-03-01' })).toEqual([]);
  });
  it('nothing is billed for a running month', () => {
    expect(periodsDue({ start: '2026-12-01', cycle: 'MONTH_END', asOf: '2026-12-20' })).toEqual([]);
  });
  it('anniversary cycle runs from the start date', () => {
    expect(cycleOf('2026-01-31', 'ANNIVERSARY', '2026-03-05')).toEqual({ from: '2026-02-28', to: '2026-03-30', days: 31 });
    const p = periodsDue({ start: '2026-10-15', cycle: 'ANNIVERSARY', asOf: '2026-12-20' });
    expect(p.map((x) => [x.from, x.to])).toEqual([['2026-10-15', '2026-11-14'], ['2026-11-15', '2026-12-14']]);
  });
  it('catches up several months at once', () => {
    expect(periodsDue({ start: '2026-04-01', cycle: 'MONTH_END', asOf: '2026-12-20' })).toHaveLength(8);
  });
});

describe('rent charge', () => {
  it('monthly rent pro-rates part months by days of the month', () => {
    expect(rentCharge('MONTH', '185000', 20, 31)).toBe('119354.84');
    expect(rentCharge('MONTH', '185000', 30, 30)).toBe('185000.00');
  });
  it('daily and weekly', () => {
    expect(rentCharge('DAY', '6500', 10, 31)).toBe('65000.00');
    expect(rentCharge('WEEK', '42000', 10, 31)).toBe('60000.00');
  });
  it('minimum period top-up', () => {
    expect(minimumTopUpDays(18, 30)).toBe(12);
    expect(minimumTopUpDays(45, 30)).toBe(0);
    expect(dayRate('MONTH', '180000')).toBe('6000.00');
  });
});

describe('rental availability', () => {
  const ok = { serial: 'SP-1', status: 'AVAILABLE', ownershipType: 'RENTAL_FLEET', warehouseKind: 'RENTAL_YARD' };
  it('only free machines in the rental yard go out', () => {
    expect(rentalDispatchIssue(ok)).toBeNull();
    expect(rentalDispatchIssue({ ...ok, warehouseKind: 'FG' })).toMatch(/not in the rental yard/);
    expect(rentalDispatchIssue({ ...ok, status: 'RENTED' })).toMatch(/rented/);
    expect(rentalDispatchIssue({ ...ok, status: 'UNDER_MAINTENANCE' })).toMatch(/under maintenance/);
    expect(rentalDispatchIssue({ ...ok, bookedByOther: 'SP/RA/26-27/0002' })).toMatch(/booked on agreement/);
    expect(rentalDispatchIssue({ ...ok, ownershipType: 'SOLD' })).toMatch(/not in the rental fleet/);
  });
  it('booking overlap, open-ended until return', () => {
    expect(rangesOverlap({ from: '2026-12-01', to: '2026-12-31' }, { from: '2026-12-31', to: '2027-01-10' })).toBe(true);
    expect(rangesOverlap({ from: '2026-12-01', to: '2026-12-31' }, { from: '2027-01-01' })).toBe(false);
    expect(rangesOverlap({ from: '2026-12-01' }, { from: '2027-06-01', to: '2027-06-30' })).toBe(true);
  });
});

describe('security deposit is a liability', () => {
  it('held = received − refunded − adjusted; never refund more', () => {
    const held = depositHeld([{ kind: 'RECEIVED', amount: '200000' }, { kind: 'ADJUSTED', amount: '50000' }]);
    expect(held).toBe('150000.00');
    expect(depositEntryIssue(held, { kind: 'REFUNDED', amount: '150000' })).toBeNull();
    expect(depositEntryIssue(held, { kind: 'REFUNDED', amount: '150001' })).toMatch(/Only ₹1,50,000.00/);
  });
});
