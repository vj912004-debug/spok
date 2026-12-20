import { describe, expect, it } from 'vitest';
import {
  adjustAdvances, allocateReceipt, assertProformaAllowed, canMoveLead, cleanLeadRows, creditCheck, isFullyInvoiced,
  laneOf, lineBalances, quoteFollowUpDate, validateLost,
} from '../src';

describe('credit limit', () => {
  const base = { creditLimit: '1000000', outstanding: '600000', openOrders: '100000', unadjustedAdvances: '50000' };
  it('passes inside the limit', () => {
    expect(creditCheck({ ...base, orderValue: '300000', mode: 'WARN' }).action).toBe('NONE');
  });
  it('asks for approval over the limit in WARN mode', () => {
    const r = creditCheck({ ...base, orderValue: '400000', mode: 'WARN' });
    expect(r.action).toBe('APPROVAL');
    expect(r.exposure).toBe('1050000.00');
    expect(r.message).toContain('₹10,00,000.00');
    expect(r.message).toContain('₹50,000.00');
  });
  it('blocks in BLOCK mode, ignores OFF and no limit', () => {
    expect(creditCheck({ ...base, orderValue: '400000', mode: 'BLOCK' }).action).toBe('BLOCK');
    expect(creditCheck({ ...base, orderValue: '400000', mode: 'OFF' }).action).toBe('NONE');
    expect(creditCheck({ ...base, creditLimit: 0, orderValue: '99999999', mode: 'BLOCK' }).action).toBe('NONE');
  });
});

describe('advance adjustment', () => {
  it('uses advances oldest first up to the invoice total', () => {
    const r = adjustAdvances('1180000.00', [
      { id: 'r2', unadjusted: '500000', date: '2026-05-10' },
      { id: 'r1', unadjusted: '300000', date: '2026-04-02' },
    ]);
    expect(r.allocations).toEqual([{ id: 'r1', amount: '300000.00' }, { id: 'r2', amount: '500000.00' }]);
    expect(r.adjusted).toBe('800000.00');
    expect(r.balanceDue).toBe('380000.00');
  });
  it('never adjusts more than the invoice', () => {
    const r = adjustAdvances('100000', [{ id: 'a', unadjusted: '250000.50' }]);
    expect(r.allocations).toEqual([{ id: 'a', amount: '100000.00' }]);
    expect(r.balanceDue).toBe('0.00');
  });
  it('handles no advances and paise exactly', () => {
    expect(adjustAdvances('10.10', []).balanceDue).toBe('10.10');
    expect(adjustAdvances('0.30', [{ id: 'a', unadjusted: '0.10' }, { id: 'b', unadjusted: '0.20' }]).balanceDue).toBe('0.00');
  });
});

describe('receipt allocation', () => {
  const inv = [{ id: 'i2', balanceDue: '200000', date: '2026-06-01' }, { id: 'i1', balanceDue: '100000', date: '2026-05-01' }];
  it('pays oldest first and keeps the rest on account', () => {
    const r = allocateReceipt('250000', inv);
    expect(r.allocations).toEqual([{ id: 'i1', amount: '100000.00' }, { id: 'i2', amount: '150000.00' }]);
    expect(r.onAccount).toBe('0.00');
    expect(allocateReceipt('400000', inv).onAccount).toBe('100000.00');
  });
  it('checks explicit allocations', () => {
    expect(allocateReceipt('250000', inv, [{ id: 'i2', amount: '200000' }]).onAccount).toBe('50000.00');
    expect(() => allocateReceipt('250000', inv, [{ id: 'i1', amount: '100001' }])).toThrow(/more than/);
    expect(() => allocateReceipt('50000', inv, [{ id: 'i1', amount: '60000' }])).toThrow(/more than the receipt/);
    expect(() => allocateReceipt('50000', inv, [{ id: 'x', amount: '1' }])).toThrow(/not open/);
  });
});

describe('proforma on a fully invoiced order', () => {
  const lines = [{ id: 'l1', qty: '1' }, { id: 'l2', qty: '2' }];
  it('allows while anything is left to invoice', () => {
    expect(isFullyInvoiced(lines, { l1: '1', l2: '1' })).toBe(false);
    expect(() => assertProformaAllowed('SP/SO/26-27/0001', lines, { l1: '1' })).not.toThrow();
  });
  it('blocks once everything is invoiced', () => {
    expect(() => assertProformaAllowed('SP/SO/26-27/0001', lines, { l1: '1', l2: '2' })).toThrow(/fully invoiced/);
  });
});

describe('conversion lanes', () => {
  it('a proforma does not use up the quantity left to invoice', () => {
    expect(laneOf('SO', 'PI')).toBe('PI');
    expect(laneOf('SO', 'TI')).toBe('MAIN');
    expect(laneOf('SO', 'PL')).toBe('MAIN');
    const children = [{ sourceLineId: 'l1', qty: '1', docStatus: 'APPROVED', docType: 'PI' }];
    expect(lineBalances([{ id: 'l1', qty: '1' }], children, { from: 'SO', lane: 'MAIN' })[0]!.remaining).toBe('1.000');
    expect(lineBalances([{ id: 'l1', qty: '1' }], children, { from: 'SO', lane: 'PI' })[0]!.remaining).toBe('0.000');
  });
});

describe('CRM', () => {
  it('lead stages', () => {
    expect(canMoveLead('NEW', 'CONTACTED')).toBeNull();
    expect(canMoveLead('NEW', 'ENQUIRY')).toMatch(/converting/);
    expect(canMoveLead('ENQUIRY', 'LOST')).toMatch(/already/);
    expect(canMoveLead('NEW', 'WON')).toMatch(/Unknown/);
  });
  it('quote follow-up date', () => {
    expect(quoteFollowUpDate('2026-03-30', 3)).toBe('2026-04-02');
    expect(quoteFollowUpDate('2026-03-30', 3, '2026-04-05')).toBe('2026-04-08');
  });
  it('lost reason', () => {
    expect(validateLost({ reason: 'PRICE' }, ['PRICE', 'OTHER'])).toBeNull();
    expect(validateLost({ reason: 'OTHER', remarks: 'x' }, ['PRICE', 'OTHER'])).toMatch(/Describe/);
    expect(validateLost({}, ['PRICE'])).toMatch(/Choose/);
  });
  it('lead import skips duplicates and bad phones', () => {
    const r = cleanLeadRows(
      [{ name: 'A', phone: '+91 98250 11111' }, { name: 'B', phone: '9825011111' }, { name: 'C', phone: '12345' }, { company: 'D Ltd', email: 'd@x.in' }, { name: 'E', email: 'KNOWN@x.in' }],
      { phones: [], emails: ['known@x.in'] },
    );
    expect(r.ok.map((x) => x.name)).toEqual(['A', 'D Ltd']);
    expect(r.ok[0]!.phone).toBe('9825011111');
    expect(r.skipped.map((s) => s.row)).toEqual([3, 4, 6]);
  });
});
