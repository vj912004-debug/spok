import { describe, expect, it } from 'vitest';
import {
  buildIrnPayload, canCancelIrn, canMoveJobCard, creditNoteCheck, creditNoteDeadline, dispatchSerialIssues, ewbRequired, ewbValidUpto,
  fatResult, finalPrintAllowed, inWarranty, irnRequired, noteEffect, warrantyEnd,
} from '../src';

const limits = { bdvMinKv: 60, ppmMax: 15, vacuumMaxMbar: 1, flowMinPct: 90, ratedLph: 6000 };

describe('job card stages', () => {
  it('moves one step forward, or back for rework', () => {
    expect(canMoveJobCard(null, 'FABRICATION').ok).toBe(true);
    expect(canMoveJobCard('FABRICATION', 'WIRING').reason).toMatch(/Finish ASSEMBLY/);
    expect(canMoveJobCard('WIRING', 'ASSEMBLY').ok).toBe(true);
    expect(canMoveJobCard('COMPLETED', 'PAINTING').ok).toBe(false);
  });
});

describe('FAT', () => {
  it('passes inside limits', () => {
    const r = fatResult({ vacuumMbar: '0.8', flowLph: 5600, outletBdvKv: 72, outletPpm: 8, heaterOk: true }, limits);
    expect(r.pass).toBe(true);
  });
  it('fails low BDV and low flow, naming both', () => {
    const r = fatResult({ vacuumMbar: '0.8', flowLph: 5000, outletBdvKv: 55, outletPpm: 8, heaterOk: true }, limits);
    expect(r.pass).toBe(false);
    expect(r.summary).toMatch(/Outlet BDV 55 kV/);
    expect(r.summary).toMatch(/Flow rate 5000 LPH \(needs ≥ 5400 LPH/);
  });
  it('fails when heaters are not OK and refuses missing readings', () => {
    expect(fatResult({ vacuumMbar: 1, flowLph: 6000, outletBdvKv: 70, outletPpm: 10 }, limits).pass).toBe(false);
    expect(() => fatResult({ vacuumMbar: 1, flowLph: '', outletBdvKv: 70, outletPpm: 10 }, limits)).toThrow(/flow rate/);
  });
});

describe('warranty', () => {
  it('runs N months from commissioning, last day inclusive', () => {
    expect(warrantyEnd('2026-04-15', 12)).toBe('2027-04-14');
    expect(warrantyEnd('2026-01-31', 1)).toBe('2026-02-27');
    expect(inWarranty('2027-04-14', '2027-04-14')).toBe(true);
    expect(inWarranty('2027-04-14', '2027-04-15')).toBe(false);
  });
});

describe('dispatch serial check', () => {
  it('needs a serial with qty 1 and no duplicates', () => {
    const issues = dispatchSerialIssues([
      { lineNo: 1, isMachine: true, machineId: null, qty: 1, description: 'Filtration plant' },
      { lineNo: 2, isMachine: true, machineId: 'm1', qty: 2 },
      { lineNo: 3, isMachine: true, machineId: 'm1', qty: 1 },
      { lineNo: 4, isMachine: false, qty: 10 },
    ]);
    expect(issues).toHaveLength(3);
    expect(issues[0]).toMatch(/Line 1: choose the machine serial/);
    expect(issues[2]).toMatch(/already on line 2/);
  });
});

describe('credit and debit notes', () => {
  it('section 34 deadline is 30 Nov after the FY', () => {
    expect(creditNoteDeadline('2026-03-31')).toBe('2026-11-30');
    expect(creditNoteDeadline('2026-04-01')).toBe('2027-11-30');
  });
  it('a credit note cannot exceed what is left on the invoice', () => {
    const base = { invoiceTotal: '118000', invoiceDate: '2026-12-01', noteDate: '2026-12-10' };
    expect(creditNoteCheck({ ...base, earlierCredits: '100000', noteTotal: '18000' })).toBeNull();
    expect(creditNoteCheck({ ...base, earlierCredits: '100000', noteTotal: '18001' })).toMatch(/₹18,000.00 left/);
    expect(creditNoteCheck({ ...base, earlierCredits: 0, noteTotal: '100', noteDate: '2028-01-01' })).toMatch(/until 30-11-2027/);
  });
  it('CN reduces the invoice balance and keeps any excess as credit; DN adds', () => {
    expect(noteEffect('CN', '50000', '10000')).toEqual({ applied: '10000.00', invoiceBalance: '40000.00', leftOnNote: '0.00' });
    expect(noteEffect('CN', '5000', '10000')).toEqual({ applied: '5000.00', invoiceBalance: '0.00', leftOnNote: '5000.00' });
    expect(noteEffect('DN', '5000', '1180')).toEqual({ applied: '1180.00', invoiceBalance: '6180.00', leftOnNote: '0.00' });
  });
});

describe('e-invoice and e-way bill', () => {
  it('IRN only for B2B invoices of an e-invoice company; final print waits for it', () => {
    expect(irnRequired({ einvoiceApplicable: true, buyerGstin: '24AAACG1234A1Z5', docType: 'TI' })).toBe(true);
    expect(irnRequired({ einvoiceApplicable: true, buyerGstin: null, docType: 'TI' })).toBe(false);
    expect(finalPrintAllowed({ einvoiceApplicable: true, buyerGstin: '24AAACG1234A1Z5', docType: 'TI', irn: null })).toBe(false);
    expect(finalPrintAllowed({ einvoiceApplicable: true, buyerGstin: '24AAACG1234A1Z5', docType: 'TI', irn: 'abc' })).toBe(true);
  });
  it('IRN cancel only within 24 hours', () => {
    const ack = new Date('2026-12-01T10:00:00Z');
    expect(canCancelIrn(ack, new Date('2026-12-02T09:59:00Z'))).toBe(true);
    expect(canCancelIrn(ack, new Date('2026-12-02T10:01:00Z'))).toBe(false);
  });
  it('EWB above ₹50,000 of goods; services never; validity 1 day / 200 km', () => {
    expect(ewbRequired([{ hsn: '8421', taxable: 45000, tax: 8100 }])).toBe(true);
    expect(ewbRequired([{ hsn: '8421', taxable: 40000, tax: 7200 }])).toBe(false);
    expect(ewbRequired([{ hsn: '998719', taxable: 500000, tax: 90000 }])).toBe(false);
    expect(ewbValidUpto('2026-12-20', 450)).toBe('2026-12-23');
  });
  it('builds the IRP payload and reports what the IRP would reject', () => {
    const seller = { gstin: '24ABACS2821F1ZT', legalName: 'Sumesh Petroleum Pvt Ltd', address1: 'Plot 226-227 GIDC Makarpura', city: 'Vadodara', pincode: '390010', stateCode: '24' };
    const line = { slNo: 1, description: 'Filtration plant 6KL', hsn: '8421', isService: false, qty: 1, uom: 'NOS', rate: 100000, discount: 0, taxable: 100000, gstRate: 18, igst: 0, cgst: 9000, sgst: 9000, total: 118000 };
    const ok = buildIrnPayload({ docType: 'INV', docNo: 'SP/TI/26-27/0001', docDate: '2026-12-20', seller, buyer: { ...seller, gstin: '24ABACS2821F1ZT' }, posStateCode: '24', lines: [line], total: 118000 });
    expect(ok.errors).toEqual([]);
    expect((ok.payload.DocDtls as { Dt: string }).Dt).toBe('20/12/2026');
    const bad = buildIrnPayload({ docType: 'INV', docNo: 'SP/TI/26-27/0001', docDate: '2026-12-20', seller, buyer: { ...seller, pincode: '39001' }, posStateCode: '24', lines: [{ ...line, hsn: '' }], total: 120000 });
    expect(bad.errors.join(' | ')).toMatch(/Buyer pincode/);
    expect(bad.errors.join(' | ')).toMatch(/HSN/);
    expect(bad.errors.join(' | ')).toMatch(/do not add up/);
  });
});

describe('credit notes do not use up invoice quantity', () => {
  it('a second note on the same line is still possible', async () => {
    const { lineBalances } = await import('../src');
    const b = lineBalances([{ id: 'l1', qty: 1 }], [{ sourceLineId: 'l1', qty: 1, docStatus: 'APPROVED', docType: 'CN' }], { from: 'TI', lane: 'CN' });
    expect(b[0]!.remaining).toBe('1.000');
    const icr = lineBalances([{ id: 'l1', qty: 1 }], [{ sourceLineId: 'l1', qty: 1, docStatus: 'APPROVED', docType: 'ICR' }], { from: 'TI', lane: 'ICR' });
    expect(icr[0]!.remaining).toBe('0.000');
  });
});
