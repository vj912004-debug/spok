import { describe, expect, it } from 'vitest';
import { OPENING_BALANCE_COLUMNS, OPENING_STOCK_COLUMNS, docImportColumns, groupDocRows, parseAmount, parseCsv, parseImportDate, parseOpeningBalances, parseOpeningStock } from '../src/importing';

describe('import parsing', () => {
  it('reads CSV with quotes, commas and CRLF', () => {
    const rows = parseCsv('\uFEFFName,Amount\r\n"Patel, Shah & Co","1,25,000"\r\n"He said ""hi""",5\r\n,\r\n');
    expect(rows).toEqual([{ Name: 'Patel, Shah & Co', Amount: '1,25,000' }, { Name: 'He said "hi"', Amount: '5' }]);
  });
  it('reads Indian dates day-first, and rejects impossible ones', () => {
    expect(parseImportDate('05-04-2026')).toBe('2026-04-05');
    expect(parseImportDate('5/4/26')).toBe('2026-04-05');
    expect(parseImportDate('31.03.2026')).toBe('2026-03-31');
    expect(parseImportDate('2026-04-05')).toBe('2026-04-05');
    expect(parseImportDate('05-Apr-2026')).toBe('2026-04-05');
    expect(parseImportDate('46117')).toBe('2026-04-05');
    expect(parseImportDate('31-02-2026')).toBeNull();
    expect(parseImportDate('soon')).toBeNull();
  });
  it('reads amounts with ₹, Indian commas, brackets and Dr/Cr', () => {
    expect(parseAmount('₹ 1,25,000.50')).toBe('125000.5');
    expect(parseAmount('(500)')).toBe('-500');
    expect(parseAmount('2,000 Cr')).toBe('-2000');
    expect(parseAmount('2,000Dr')).toBe('2000');
    expect(parseAmount('12a')).toBeNull();
  });
  it('checks opening stock rows', () => {
    const r = parseOpeningStock([
      { 'Item code *': 'PUMP-01', 'Store *': 'Main store', 'Quantity *': '4', 'Rate *': '12,500' },
      { 'Item code *': 'OFM-6K', 'Store *': 'Rental yard', 'Quantity *': '2', 'Rate *': '900000', 'Serial no.': 'SP-1' },
      { 'Item code *': '', 'Store *': 'Main store', 'Quantity *': '0', 'Rate *': '-1' },
    ]);
    expect(r.ok).toHaveLength(1);
    expect(r.ok[0]).toMatchObject({ item: 'PUMP-01', qty: '4', rate: '12500' });
    expect(r.bad.map((b) => b.row)).toEqual([3, 4]);
    expect(r.bad[0]!.errors[0]).toMatch(/serial/i);
    expect(r.bad[1]!.errors).toHaveLength(3);
  });
  it('checks opening receivables / payables against the cut-over date', () => {
    const r = parseOpeningBalances([
      { 'Party type': 'Customer', 'Party code or GSTIN': 'CUST-0001', 'Bill no.': 'SP/1234', 'Bill date': '15-02-2026', 'Due date': '17-03-2026', 'Amount outstanding': '2,36,000' },
      { 'Party type': 'Supplier', 'Party code': 'VEN-0003', 'Bill no.': 'B-9', 'Bill date': '10-03-2026', 'Amount': '50000' },
      { 'Party type': 'Customer', 'Party code or GSTIN': 'CUST-0001', 'Bill no.': 'SP/1234', 'Bill date': '15-02-2026', 'Amount outstanding': '1' },
      { 'Party type': 'Customer', 'Party code or GSTIN': 'CUST-0002', 'Bill no.': 'X', 'Bill date': '10-04-2026', 'Amount outstanding': '0' },
    ], '2026-03-31');
    expect(r.ok.map((o) => [o.partyType, o.amount, o.dueDate])).toEqual([['CUSTOMER', '236000', '2026-03-17'], ['VENDOR', '50000', null]]);
    expect(r.bad[0]!.errors[0]).toMatch(/twice/);
    expect(r.bad[1]!.errors.join(' ')).toMatch(/cut-over/);
    expect(r.bad[1]!.errors.join(' ')).toMatch(/more than 0/);
  });
  it('groups open sales-order rows into documents', () => {
    const cols = docImportColumns('SO');
    expect(cols.slice(0, 3)).toEqual(['Reference *', 'Date *', 'Customer code or GSTIN *']);
    expect(cols).toContain('Item code');
    const r = groupDocRows('SO', [
      { Reference: 'SO-OLD-1', Date: '01-03-2026', 'Customer code or GSTIN': 'CUST-0001', 'Customer PO no. [refNo]': 'PO/77', 'Delivery date * [deliveryDate]': '30-04-2026', Description: 'OFM 6000 LPH', Quantity: '1', Rate: '18,50,000' },
      { Reference: 'SO-OLD-1', Description: 'Spares kit', Quantity: '2', Rate: '15000', 'GST %': '18' },
      { Reference: 'SO-OLD-2', Date: '99-99-2026', 'Customer code or GSTIN': 'CUST-0002', Description: 'x', Quantity: '-1' },
      { Description: 'orphan' },
    ]);
    expect(r.docs).toHaveLength(1);
    expect(r.docs[0]).toMatchObject({ ref: 'SO-OLD-1', date: '2026-03-01', party: 'CUST-0001', rows: [2, 3], fields: { refNo: 'PO/77', deliveryDate: '2026-04-30' } });
    expect(r.docs[0]!.lines.map((l) => [l.description, l.qty, l.rate, l.taxRatePct])).toEqual([['OFM 6000 LPH', '1', '1850000', '18'], ['Spares kit', '2', '15000', '18']]);
    const errs = r.bad.flatMap((b) => b.errors).join(' | ');
    expect(errs).toMatch(/Reference is required/);
    expect(errs).toMatch(/SO-OLD-2: Date/);
    expect(errs).toMatch(/quantity/);
  });

  it('reads files that use the template headers exactly', () => {
    const row = (cols: string[], vals: string[]) => Object.fromEntries(cols.map((c, i) => [c, vals[i] ?? '']));
    const ob = parseOpeningBalances([row(OPENING_BALANCE_COLUMNS, ['Customer', 'CUST-1', 'B-1', '01-03-2026', '', '1,000'])], '2026-04-01');
    expect(ob.bad).toEqual([]);
    expect(ob.ok[0]).toMatchObject({ partyType: 'CUSTOMER', party: 'CUST-1', amount: '1000' });
    const os = parseOpeningStock([row(OPENING_STOCK_COLUMNS, ['P-1', 'WH', '2', '10'])]);
    expect(os.bad).toEqual([]);
  });
});
