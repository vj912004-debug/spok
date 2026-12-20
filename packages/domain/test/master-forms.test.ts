import { describe, expect, it } from 'vitest';
import { MASTERS, cleanMaster } from '../src';

describe('cleanMaster', () => {
  const cust = MASTERS.customers!;
  it('requires mandatory fields on create, not on partial update', () => {
    expect(cleanMaster(cust, {}).errors.companyName).toMatch(/required/);
    expect(cleanMaster(cust, {}, true).errors).toEqual({});
  });
  it('rejects a GSTIN with a wrong check character and accepts a valid one', () => {
    expect(cleanMaster(cust, { companyName: 'X', gstin: '24AABCG1234A1Z5' }).errors.gstin).toBeTruthy();
    const ok = cleanMaster(cust, { companyName: 'X', gstin: '24abacs2821f1zt' });
    expect(ok.errors).toEqual({});
    expect(ok.data.gstin).toBe('24ABACS2821F1ZT');
  });
  it('keeps money as strings, strips Indian commas, refuses negatives', () => {
    expect(cleanMaster(cust, { companyName: 'X', creditLimit: '1,00,000' }).data.creditLimit).toBe('100000');
    expect(cleanMaster(cust, { companyName: 'X', creditLimit: '-5' }).errors.creditLimit).toMatch(/negative/);
  });
  it('parses DD-MM-YYYY dates', () => {
    const r = cleanMaster(MASTERS.machines!, { serialNumber: 'S1', name: 'M', ownershipType: 'SOLD', warrantyEnd: '31-03-2027' });
    expect((r.data.warrantyEnd as Date).toISOString().slice(0, 10)).toBe('2027-03-31');
  });
  it('validates select options, PIN, HSN and drops read-only codes', () => {
    expect(cleanMaster(cust, { companyName: 'X', category: 'NOPE' }).errors.category).toBeTruthy();
    expect(cleanMaster(cust, { companyName: 'X', billingPincode: '039001' }).errors.billingPincode).toBeTruthy();
    const item = cleanMaster(MASTERS.items!, { name: 'I', productType: 'SPARE', uom: 'NOS', hsnCode: '12', productCode: 'HACK' });
    expect(item.errors.hsnCode).toBeTruthy();
    expect(item.data.productCode).toBeUndefined();
  });
});
