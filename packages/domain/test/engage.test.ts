import { describe, expect, it } from 'vitest';
import { buildAlerts, docMessage, emailList, fillTemplate, visibleAlerts, waNumber } from '../src/engage';

describe('messaging helpers', () => {
  it('WhatsApp numbers', () => {
    expect(waNumber('98250 12345')).toBe('919825012345');
    expect(waNumber('+91-98250-12345')).toBe('919825012345');
    expect(waNumber('098250 12345')).toBe('919825012345');
    expect(waNumber('0265 2638888')).toBeNull(); // landline with STD code
    expect(waNumber('')).toBeNull();
  });
  it('e-mail lists', () => {
    expect(emailList('a@x.com, B@x.com; a@x.com')).toEqual({ ok: ['a@x.com', 'b@x.com'], bad: null });
    expect(emailList('a@x.com, nope').bad).toBe('nope');
  });
  it('templates and default document message', () => {
    expect(fillTemplate('Hi {{ name }}, {{missing}}!', { name: 'GPTL' })).toBe('Hi GPTL, !');
    const m = docMessage({ docLabel: 'Tax Invoice', docNo: 'SP/TI/26-27/0001', docDate: '2026-12-20', party: 'GPTL', amount: '118000', dueDate: '2027-01-19', company: 'Sumesh Petroleum' }, 'WHATSAPP');
    expect(m.body).toBe('Dear GPTL, please find our tax invoice SP/TI/26-27/0001 dated 20-12-2026 for ₹1,18,000.00, due on 19-01-2027. — Sumesh Petroleum');
    expect(m.subject).toBe('Tax Invoice SP/TI/26-27/0001 — Sumesh Petroleum');
  });
});

describe('smart alerts', () => {
  const base = { today: '2026-12-20', overdueInvoices: [], followUpsDue: 0, approvalsWaiting: [], reorderItems: 0, rentPeriodsDue: 0, amcVisitsDue: 0, amcRenewals: 0, serviceOpen: [], warrantyEndingSoon: 0, billsDueThisWeek: [] };
  it('orders by urgency and filters by permission', () => {
    const a = buildAlerts({ ...base, followUpsDue: 3, overdueInvoices: [{ due: '2026-08-01', balance: '50000' }, { due: '2026-12-01', balance: '10000' }], serviceOpen: [{ priority: 'NORMAL', since: '2026-12-19' }] });
    expect(a.map((x) => [x.key, x.level])).toEqual([['overdue', 'critical'], ['service', 'info'], ['followups', 'info']]);
    expect(a[0]!.detail).toBe('₹60,000.00 past due, 1 over 90 days');
    expect(visibleAlerts(a, ['crm:view']).map((x) => x.key)).toEqual(['followups']);
  });
  it('nothing to say gives no alerts', () => { expect(buildAlerts(base)).toEqual([]); });
});
