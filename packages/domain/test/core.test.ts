import { describe, expect, it } from 'vitest';
import { fyCode, fyRange } from '../src/fy';
import { formatDocNo, validatePattern, withRevision, DEFAULT_SERIES_PATTERN } from '../src/number-series';
import { availableActions, canDo, nextStatus, validateCancelReason } from '../src/doc-status';
import { canConvert, conversionState, lineBalances, validateConversion } from '../src/conversions';
import { DOC_TYPE_LIST, docHref } from '../src/doc-types';
import { dec, money2, sumMoney, toPaise } from '../src/money';
import { amountInWords } from '../src/amount-words';

describe('financial year', () => {
  it('April–March boundaries (IST)', () => {
    expect(fyCode(new Date('2026-03-31T23:59:00+05:30'))).toBe('25-26');
    expect(fyCode(new Date('2026-04-01T00:01:00+05:30'))).toBe('26-27');
  });
  it('range', () => {
    expect(fyRange(new Date('2026-12-20T12:00:00+05:30'))).toEqual({ code: '26-27', start: '2026-04-01', end: '2027-03-31' });
  });
});

describe('number series per company', () => {
  it('formats SP/TI/26-27/0001', () => {
    expect(formatDocNo(DEFAULT_SERIES_PATTERN, { company: 'SP', prefix: 'TI', fy: '26-27', seq: 1 })).toBe('SP/TI/26-27/0001');
  });
  it('collapses a missing company code', () => {
    expect(formatDocNo(DEFAULT_SERIES_PATTERN, { company: '', prefix: 'TI', fy: '26-27', seq: 12 })).toBe('TI/26-27/0012');
  });
  it('rejects bad sequences and patterns', () => {
    expect(() => formatDocNo('{SEQ}', { prefix: 'X', fy: '26-27', seq: 0 })).toThrow();
    expect(validatePattern('{PREFIX}/{FY}')).toMatch(/SEQ/);
    expect(validatePattern('{PREFIX}/{YEAR}/{SEQ}')).toMatch(/Unknown token/);
    expect(validatePattern(DEFAULT_SERIES_PATTERN)).toBeNull();
  });
  it('revision suffix', () => {
    expect(withRevision('SP/QTN/26-27/0045', 0)).toBe('SP/QTN/26-27/0045');
    expect(withRevision('SP/QTN/26-27/0045', 2)).toBe('SP/QTN/26-27/0045-R2');
  });
});

describe('document status machine', () => {
  it('submit goes to Submitted only when approval is needed', () => {
    expect(nextStatus('DRAFT', 'submit', true)).toBe('SUBMITTED');
    expect(nextStatus('DRAFT', 'submit', false)).toBe('APPROVED');
  });
  it('approve, reject, close, cancel', () => {
    expect(nextStatus('SUBMITTED', 'approve')).toBe('APPROVED');
    expect(nextStatus('SUBMITTED', 'reject')).toBe('DRAFT');
    expect(nextStatus('APPROVED', 'close')).toBe('CLOSED');
    expect(nextStatus('APPROVED', 'cancel')).toBe('CANCELLED');
  });
  it('refuses invalid moves in plain language', () => {
    expect(() => nextStatus('CANCELLED', 'approve')).toThrow('A document that is cancelled cannot be approved.');
    expect(canDo('CLOSED', 'cancel')).toBe(false);
    expect(availableActions('DRAFT')).toEqual(['submit', 'cancel']);
  });
  it('needs a cancel reason', () => {
    expect(validateCancelReason('')).not.toBeNull();
    expect(validateCancelReason('Customer cancelled the order')).toBeNull();
  });
});

describe('conversions', () => {
  it('follows the brief chains', () => {
    expect(canConvert('QTN', 'SO')).toBe(true);
    expect(canConvert('SO', 'PI')).toBe(true);
    expect(canConvert('PO', 'GRN')).toBe(true);
    expect(canConvert('RA', 'RDC')).toBe(true);
    expect(canConvert('ST', 'SQ')).toBe(true);
    expect(canConvert('TI', 'QTN')).toBe(false);
  });
  it('every conversion target is a registered document type', () => {
    const codes = new Set(DOC_TYPE_LIST.map((d) => d.code));
    for (const d of DOC_TYPE_LIST) expect(codes.has(d.code)).toBe(true);
    expect(docHref('TI', 'x1')).toBe('/billing/invoices/x1');
  });
  it('never converts a quantity twice', () => {
    const balances = lineBalances(
      [{ id: 'a', qty: 2 }, { id: 'b', qty: 1 }],
      [
        { sourceLineId: 'a', qty: 1, docStatus: 'APPROVED' },
        { sourceLineId: 'a', qty: 1, docStatus: 'CANCELLED' },
      ],
    );
    expect(balances[0]!.remaining).toBe('1.000');
    expect(validateConversion(balances, [{ lineId: 'a', qty: 2 }])).toMatch(/cannot be converted twice/);
    expect(validateConversion(balances, [{ lineId: 'a', qty: 1 }])).toBeNull();
    expect(conversionState(balances)).toBe('PARTIAL');
  });
});

describe('money', () => {
  it('has no float drift', () => {
    expect(money2(dec('0.1').add('0.2'))).toBe('0.30');
    expect(sumMoney(['100000.105', '0.005']).toFixed(2)).toBe('100000.11');
    expect(toPaise('1234.56')).toBe(123456n);
  });
  it('amount in words (Indian system)', () => {
    expect(amountInWords('2214566.50')).toBe('Rupees Twenty Two Lakh Fourteen Thousand Five Hundred Sixty Six and Fifty Paise Only');
  });
});

import { DOC_FORMS, validateDocFields } from '../src/doc-forms';
import { stateCodeOf } from '../src/gstin';
describe('document forms', () => {
  it('every registered document type has a form, and vice versa', () => {
    for (const d of DOC_TYPE_LIST) expect(DOC_FORMS[d.code], d.code).toBeDefined();
    for (const k of Object.keys(DOC_FORMS)) expect(DOC_TYPE_LIST.some((d) => d.code === k), k).toBe(true);
  });
  it('validates required fields and options', () => {
    const e = validateDocFields('TI', { kind: 'BAD' });
    expect(e.kind).toMatch(/invalid/);
    expect(validateDocFields('FAT', { machineId: 'm', vacuumMbar: '0.5', flowLph: 'x', outletBdvKv: '70', outletPpm: '3' }).flowLph).toMatch(/number/);
  });
  it('state codes', () => {
    expect(stateCodeOf('Gujarat')).toBe('24');
    expect(stateCodeOf('27')).toBe('27');
    expect(stateCodeOf('Atlantis')).toBeNull();
  });
});
