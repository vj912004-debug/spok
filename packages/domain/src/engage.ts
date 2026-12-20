import { diffDays } from './dates';
import { dec, type Numeric } from './money';
import { formatDate, formatINR } from './format';

/**
 * Phase 8 messaging and smart-alert rules: WhatsApp numbers, e-mail checks, message templates,
 * and the alert list each role sees on the dashboard and in the daily digest.
 */

/** WhatsApp Cloud API wants the country code and digits only: 98250 12345 → 919825012345. */
export function waNumber(phone: string | null | undefined, defaultCountry = '91'): string | null {
  let d = (phone ?? '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  if (d.length === 10) return /^[6-9]/.test(d) ? `${defaultCountry}${d}` : null;
  if (d.length >= 11 && d.length <= 15) return d;
  return null;
}

export const isEmail = (s: string | null | undefined) => !!s && /^[^\s@,;]+@[^\s@,;]+\.[a-z]{2,}$/i.test(s.trim());

/** Comma / semicolon separated e-mail list → clean list, or the first bad address. */
export function emailList(s: string): { ok: string[]; bad: string | null } {
  const parts = s.split(/[,;\s]+/).map((x) => x.trim()).filter(Boolean);
  const bad = parts.find((p) => !isEmail(p)) ?? null;
  return { ok: [...new Set(parts.filter(isEmail).map((p) => p.toLowerCase()))], bad };
}

/** `{{name}}` placeholders; unknown ones are left empty. */
export const fillTemplate = (tpl: string, vars: Record<string, string | number | null | undefined>) =>
  tpl.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k: string) => (vars[k] == null ? '' : String(vars[k])));

export type DocMessage = { docLabel: string; docNo: string; docDate: string; party: string | null; amount?: Numeric; dueDate?: string | null; company: string };

/** Default cover message for sending a document (the user can edit it before sending). */
export function docMessage(d: DocMessage, channel: 'EMAIL' | 'WHATSAPP') {
  const amt = d.amount != null && !dec(d.amount).isZero() ? ` for ${formatINR(d.amount)}` : '';
  const due = d.dueDate ? `, due on ${formatDate(d.dueDate)}` : '';
  const subject = `${d.docLabel} ${d.docNo} — ${d.company}`;
  const body = channel === 'WHATSAPP'
    ? `Dear ${d.party ?? 'Sir/Madam'}, please find our ${d.docLabel.toLowerCase()} ${d.docNo} dated ${formatDate(d.docDate)}${amt}${due}. — ${d.company}`
    : `Dear ${d.party ?? 'Sir/Madam'},\n\nPlease find attached our ${d.docLabel.toLowerCase()} ${d.docNo} dated ${formatDate(d.docDate)}${amt}${due}.\n\nRegards,\n${d.company}`;
  return { subject, body };
}

export type AlertLevel = 'critical' | 'warning' | 'info';
export type Alert = { key: string; level: AlertLevel; title: string; detail: string; count: number; href: string; perm: string };

export type AlertInputs = {
  today: string;
  overdueInvoices: { due: string; balance: Numeric }[];
  followUpsDue: number;
  approvalsWaiting: { since: string }[];
  reorderItems: number;
  rentPeriodsDue: number;
  amcVisitsDue: number;
  amcRenewals: number;
  serviceOpen: { priority: string; since: string }[];
  warrantyEndingSoon: number;
  billsDueThisWeek: { balance: Numeric }[];
};

/** The alert list, most urgent first; each carries the permission needed to see it. */
export function buildAlerts(x: AlertInputs): Alert[] {
  const out: Alert[] = [];
  const over90 = x.overdueInvoices.filter((i) => diffDays(i.due, x.today) > 90);
  const overdueSum = x.overdueInvoices.reduce((s, i) => s.add(dec(i.balance)), dec(0));
  if (x.overdueInvoices.length) out.push({ key: 'overdue', level: over90.length ? 'critical' : 'warning', title: `${x.overdueInvoices.length} invoice(s) overdue`, detail: `${formatINR(overdueSum)} past due${over90.length ? `, ${over90.length} over 90 days` : ''}`, count: x.overdueInvoices.length, href: '/finance/ageing', perm: 'finance:view' });
  const crit = x.serviceOpen.filter((s) => s.priority === 'CRITICAL');
  const stale = x.serviceOpen.filter((s) => diffDays(s.since, x.today) > 2);
  if (x.serviceOpen.length) out.push({ key: 'service', level: crit.length ? 'critical' : stale.length ? 'warning' : 'info', title: `${x.serviceOpen.length} service job(s) not attended`, detail: `${crit.length} critical, ${stale.length} open more than 2 days`, count: x.serviceOpen.length, href: '/service/tickets', perm: 'service:view' });
  const oldAppr = x.approvalsWaiting.filter((a) => diffDays(a.since, x.today) >= 2);
  if (x.approvalsWaiting.length) out.push({ key: 'approvals', level: oldAppr.length ? 'warning' : 'info', title: `${x.approvalsWaiting.length} document(s) awaiting approval`, detail: oldAppr.length ? `${oldAppr.length} waiting 2 days or more` : 'Approve or send back', count: x.approvalsWaiting.length, href: '/approvals', perm: 'dashboard:view' });
  if (x.rentPeriodsDue) out.push({ key: 'rent', level: 'warning', title: `${x.rentPeriodsDue} rent period(s) to invoice`, detail: 'Raise the due rent invoices', count: x.rentPeriodsDue, href: '/rental/billing', perm: 'rental:view' });
  if (x.billsDueThisWeek.length) out.push({ key: 'bills', level: 'info', title: `${x.billsDueThisWeek.length} vendor bill(s) due this week`, detail: `${formatINR(x.billsDueThisWeek.reduce((s, b) => s.add(dec(b.balance)), dec(0)))} to pay`, count: x.billsDueThisWeek.length, href: '/finance/ageing?type=VENDOR', perm: 'finance:view' });
  if (x.reorderItems) out.push({ key: 'reorder', level: 'warning', title: `${x.reorderItems} item(s) at or below reorder level`, detail: 'Raise an indent', count: x.reorderItems, href: '/stores/stock', perm: 'stores:view' });
  if (x.followUpsDue) out.push({ key: 'followups', level: 'info', title: `${x.followUpsDue} follow-up(s) due`, detail: 'Quotations and leads to chase today', count: x.followUpsDue, href: '/crm/follow-ups', perm: 'crm:view' });
  if (x.amcVisitsDue || x.amcRenewals) out.push({ key: 'amc', level: 'info', title: `AMC: ${x.amcVisitsDue} visit(s), ${x.amcRenewals} renewal(s)`, detail: 'Schedule visits and renew contracts', count: x.amcVisitsDue + x.amcRenewals, href: '/service/amc-due', perm: 'service:view' });
  if (x.warrantyEndingSoon) out.push({ key: 'warranty', level: 'info', title: `${x.warrantyEndingSoon} warranty(ies) ending in 30 days`, detail: 'Offer an AMC before cover ends', count: x.warrantyEndingSoon, href: '/machines', perm: 'machines:view' });
  const rank: Record<AlertLevel, number> = { critical: 0, warning: 1, info: 2 };
  return out.sort((a, b) => rank[a.level] - rank[b.level]);
}

export const visibleAlerts = (alerts: Alert[], perms: string[], superAdmin = false) => alerts.filter((a) => superAdmin || perms.includes(a.perm));
