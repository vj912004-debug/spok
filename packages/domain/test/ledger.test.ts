import { describe, expect, it } from 'vitest';
import { ageing, attendanceSummary, balanceSheet, cashMovement, gstr1, gstr3b, leaveDays, postingFor, profitAndLoss, reversePosting, trialBalance, type GstDoc, type PostDoc } from '../src/ledger';

const sum = (ls: { debit: string; credit: string }[], k: 'debit' | 'credit') => ls.reduce((s, l) => s + Number(l[k]), 0).toFixed(2);
const base = (o: Partial<PostDoc>): PostDoc => ({ docType: 'TI', docNo: 'X', taxableTotal: '0', cgstTotal: '0', sgstTotal: '0', igstTotal: '0', grandTotal: '0', lines: [], ...o });

describe('balance sheet and cash movement', () => {
  it('balances assets against liabilities, equity and the accumulated result', () => {
    const bs = balanceSheet([
      { code: '1100', name: 'Bank', type: 'ASSET', debit: '1500', credit: '200' },
      { code: '1200', name: 'Debtors', type: 'ASSET', debit: '590', credit: '0' },
      { code: '2100', name: 'Creditors', type: 'LIABILITY', debit: '0', credit: '300' },
      { code: '3000', name: 'Capital', type: 'EQUITY', debit: '0', credit: '1000' },
      { code: '4100', name: 'Sales', type: 'INCOME', debit: '0', credit: '890' },
      { code: '5100', name: 'Purchases', type: 'EXPENSE', debit: '300', credit: '0' },
    ]);
    expect(bs.totalAssets).toBe('1890.00');
    expect(bs.retainedResult).toBe('590.00');
    expect(bs.totalLiabilitiesAndEquity).toBe('1890.00');
    expect(bs.balanced).toBe(true);
  });
  it('reports a difference when the underlying postings do not balance', () => {
    const bs = balanceSheet([{ code: '1100', name: 'Bank', type: 'ASSET', debit: '10', credit: '0' }]);
    expect(bs.balanced).toBe(false);
    expect(bs.difference).toBe('10.00');
  });
  it('groups cash and bank movements by source', () => {
    const m = cashMovement([
      { source: 'RCPT', debit: '1000', credit: '0' },
      { source: 'PAY', debit: '0', credit: '250.50' },
      { source: 'RCPT', debit: '100', credit: '0' },
    ]);
    expect(m.inflow).toBe('1100.00');
    expect(m.outflow).toBe('250.50');
    expect(m.net).toBe('849.50');
    expect(m.rows.find((r) => r.source === 'RCPT')?.inflow).toBe('1100.00');
  });
});

describe('ledger postings', () => {
  it('rent invoice: debtors Dr, rent income Cr per machine, output GST Cr, round off', () => {
    const p = postingFor(base({ kind: 'RENT', customerId: 'c1', taxableTotal: '119354.84', cgstTotal: '10741.94', sgstTotal: '10741.94', grandTotal: '140839', lines: [{ taxable: '119354.84', cgst: '10741.94', sgst: '10741.94', igst: 0, machineId: 'm1' }] }));
    expect(sum(p, 'debit')).toBe(sum(p, 'credit'));
    expect(p.find((l) => l.key === 'DEBTORS')).toMatchObject({ debit: '140839.00', partyId: 'c1', costCentre: 'RENTAL' });
    expect(p.find((l) => l.key === 'RENT_INCOME')).toMatchObject({ credit: '119354.84', machineId: 'm1' });
    expect(p.find((l) => l.key === 'ROUND_OFF')).toMatchObject({ credit: '0.28', debit: '0.00' });
  });
  it('credit note reverses an invoice; cancellation swaps sides', () => {
    const p = postingFor(base({ docType: 'CN', customerId: 'c1', taxableTotal: '10000', igstTotal: '1800', grandTotal: '11800', lines: [{ taxable: '10000', cgst: 0, sgst: 0, igst: '1800' }] }));
    expect(p.find((l) => l.key === 'DEBTORS')!.credit).toBe('11800.00');
    expect(p.find((l) => l.key === 'GST_OUT_IGST')!.debit).toBe('1800.00');
    expect(reversePosting(p).find((l) => l.key === 'DEBTORS')!.debit).toBe('11800.00');
  });
  it('purchase bill under reverse charge: ITC Dr and RCM payable Cr, creditor for the bill value', () => {
    const p = postingFor(base({ docType: 'PB', vendorId: 'v1', reverseCharge: true, taxableTotal: '50000', cgstTotal: '4500', sgstTotal: '4500', grandTotal: '50000', lines: [{ taxable: '50000', cgst: '4500', sgst: '4500', igst: 0 }] }));
    expect(p.find((l) => l.key === 'GST_RCM')!.credit).toBe('9000.00');
    expect(p.find((l) => l.key === 'CREDITORS')!.credit).toBe('50000.00');
    expect(sum(p, 'debit')).toBe('59000.00');
  });
  it('receipt with TDS and payment with TDS', () => {
    const r = postingFor(base({ docType: 'RCPT', customerId: 'c1', grandTotal: '98000', tdsAmount: '2000', mode: 'NEFT' }));
    expect(r.map((l) => [l.key, l.debit, l.credit])).toEqual([['BANK', '98000.00', '0.00'], ['TDS_RECEIVABLE', '2000.00', '0.00'], ['DEBTORS', '0.00', '100000.00']]);
    const p = postingFor(base({ docType: 'PAY', vendorId: 'v1', grandTotal: '49000', tdsAmount: '1000', mode: 'CASH' }));
    expect(p.map((l) => [l.key, l.debit, l.credit])).toEqual([['CREDITORS', '50000.00', '0.00'], ['CASH', '0.00', '49000.00'], ['TDS_PAYABLE', '0.00', '1000.00']]);
  });
  it('security deposit is a liability: received, refunded, adjusted', () => {
    expect(postingFor(base({ docType: 'SD', kind: 'RECEIVED', customerId: 'c', grandTotal: '200000' })).map((l) => [l.key, l.debit])).toEqual([['BANK', '200000.00'], ['DEPOSITS', '0.00']]);
    expect(postingFor(base({ docType: 'SD', kind: 'REFUNDED', customerId: 'c', grandTotal: '200000' }))[0]).toMatchObject({ key: 'DEPOSITS', debit: '200000.00' });
    expect(postingFor(base({ docType: 'SD', kind: 'ADJUSTED', customerId: 'c', grandTotal: '5000' }))[1]).toMatchObject({ key: 'DEBTORS', credit: '5000.00' });
  });
  it('journal voucher must balance and use ledger codes', () => {
    const ok = postingFor(base({ docType: 'JV', lines: [{ taxable: 0, cgst: 0, sgst: 0, igst: 0, data: { account: '5230', debit: '500' } }, { taxable: 0, cgst: 0, sgst: 0, igst: 0, data: { account: '1110', credit: '500' } }] }));
    expect(ok.map((l) => l.code)).toEqual(['5230', '1110']);
    expect(() => postingFor(base({ docType: 'JV', lines: [{ taxable: 0, cgst: 0, sgst: 0, igst: 0, data: { account: '5230', debit: '500' } }, { taxable: 0, cgst: 0, sgst: 0, igst: 0, data: { account: '1110', credit: '400' } }] }))).toThrow(/must be equal/);
  });
  it('trial balance balances and P&L reads it', () => {
    const tb = trialBalance([
      { code: '1200', name: 'Debtors', type: 'ASSET', debit: '118000', credit: '18000' },
      { code: '4100', name: 'Sales', type: 'INCOME', debit: 0, credit: '100000' },
      { code: '5230', name: 'Office', type: 'EXPENSE', debit: '20000', credit: 0 },
      { code: '1100', name: 'Bank', type: 'ASSET', debit: '0', credit: '20000' },
    ]);
    expect(tb.balanced).toBe(true);
    expect(profitAndLoss(tb.rows).profit).toBe('80000.00');
  });
});

describe('ageing', () => {
  it('buckets by days past due', () => {
    const a = ageing([
      { partyId: 'p', party: 'P', docNo: '1', date: '2026-09-01', due: '2026-10-01', balance: '1000' },
      { partyId: 'p', party: 'P', docNo: '2', date: '2026-12-10', balance: '500' },
    ], '2026-12-20');
    expect(a.rows[0]!.buckets).toEqual(['500.00', '0.00', '1000.00', '0.00', '0.00']);
    expect(a.total).toBe('1500.00');
  });
});

describe('GST returns', () => {
  const L = (taxable: string, rate: string, intra = true, hsn = '84212300') => ({ hsn, uom: 'NOS', qty: '1', taxRatePct: rate, taxable, cgst: intra ? (+taxable * +rate / 200).toFixed(2) : '0', sgst: intra ? (+taxable * +rate / 200).toFixed(2) : '0', igst: intra ? '0' : (+taxable * +rate / 100).toFixed(2) });
  const docs: GstDoc[] = [
    { docType: 'TI', docNo: 'A', docDate: '2026-12-01', partyGstin: '24AABCG1234A1ZJ', partyName: 'G', placeOfSupply: '24', grandTotal: '118000', lines: [L('100000', '18')] },
    { docType: 'TI', docNo: 'B', docDate: '2026-12-02', placeOfSupply: '27', grandTotal: '236000', lines: [L('200000', '18', false)] },
    { docType: 'TI', docNo: 'C', docDate: '2026-12-03', placeOfSupply: '24', grandTotal: '11800', lines: [L('10000', '18', true, '998719')] },
    { docType: 'CN', docNo: 'D', docDate: '2026-12-04', partyGstin: '24AABCG1234A1ZJ', placeOfSupply: '24', grandTotal: '11800', lines: [L('10000', '18')] },
  ];
  it('GSTR-1 splits B2B, B2CL, B2CS, notes and HSN', () => {
    const r = gstr1(docs, '24');
    expect(r.counts).toEqual({ b2b: 1, b2cl: 1, cdn: 1 });
    expect(r.b2cs).toEqual([{ pos: '24', rate: '18', taxable: '10000.00', cgst: '900.00', sgst: '900.00', igst: '0.00', tax: '1800.00' }]);
    expect(r.hsn.find((h) => h.hsn === '84212300')!.taxable).toBe('290000.00');
    expect(r.total.taxable).toBe('300000.00');
  });
  it('GSTR-3B sets off ITC and keeps reverse-charge tax in cash', () => {
    const r = gstr3b(docs, [
      { docType: 'PB', docNo: 'P1', docDate: '2026-12-05', placeOfSupply: '24', grandTotal: '59000', lines: [L('50000', '18')] },
      { docType: 'PB', docNo: 'P2', docDate: '2026-12-06', placeOfSupply: '24', reverseCharge: true, grandTotal: '10000', lines: [L('10000', '18', true, '9965')] },
    ]);
    expect(r.outward.tax).toBe('54000.00');
    expect(r.itc.tax).toBe('10800.00');
    // IGST 36000 paid in cash; CGST/SGST 9000 each less ITC 5400 each, plus RCM 900 each
    expect(r.cashPayable).toEqual({ igst: '36000.00', cgst: '4500.00', sgst: '4500.00', total: '45000.00' });
  });
});

describe('HR basics', () => {
  it('leave days skip Sundays and holidays', () => {
    expect(leaveDays('2026-12-18', '2026-12-22')).toBe(4); // Fri..Tue, Sunday 20th off
    expect(leaveDays('2026-12-18', '2026-12-22', { holidays: ['2026-12-21'], halfDay: true })).toBe(2.5);
    expect(() => leaveDays('2026-12-22', '2026-12-18')).toThrow();
  });
  it('attendance summary counts half days as 0.5', () => {
    expect(attendanceSummary([{ date: 'a', status: 'PRESENT' }, { date: 'b', status: 'HALF_DAY' }, { date: 'c', status: 'LEAVE' }, { date: 'd', status: 'ABSENT' }]).days).toBe(2.5);
  });
  it('opening balances post against capital, with no income or GST', () => {
    const base = { docNo: 'OB/1', taxableTotal: 0, cgstTotal: 0, sgstTotal: 0, igstTotal: 0, grandTotal: '125000.50', lines: [], kind: 'OPENING' };
    const ti = postingFor({ ...base, docType: 'TI', customerId: 'c1' });
    expect(ti.map((p) => [p.key, p.debit, p.credit])).toEqual([['DEBTORS', '125000.50', '0.00'], ['CAPITAL', '0.00', '125000.50']]);
    expect(ti[0]!.partyId).toBe('c1');
    const pb = postingFor({ ...base, docType: 'PB', vendorId: 'v1' });
    expect(pb.map((p) => [p.key, p.debit, p.credit])).toEqual([['CAPITAL', '125000.50', '0.00'], ['CREDITORS', '0.00', '125000.50']]);
  });
});
