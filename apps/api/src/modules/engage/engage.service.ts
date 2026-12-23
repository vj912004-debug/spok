import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  DOC_TYPES, addDays, buildAlerts, dec, docMessage, emailList, finalPrintAllowed, formatDate, money2, todayIst, visibleAlerts, waNumber,
  type Alert, type AlertInputs,
} from '@sumesh/domain';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../../audit/audit.service.js';
import { DocEngineService } from '../../core/doc-engine.service.js';
import { DocPdfService } from '../../core/doc-pdf.service.js';
import { BusinessError, notFound } from '../../core/business-error.js';
import { type Ctx } from '../../core/company-context.js';
import { FinanceService } from '../finance/finance.service.js';
import { PurchaseService } from '../purchase/purchase.service.js';
import { RentalService } from '../rental/rental.service.js';
import { SalesService } from '../sales/sales.service.js';
import { ServiceService } from '../service/service.service.js';
import { MessagingGateway } from './messaging.gateway.js';

const iso = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : null);
const d0 = (s: string) => new Date(`${s}T00:00:00Z`);
const LIVE = ['APPROVED', 'CLOSED'];
const safe = async <T>(f: () => Promise<T>, fallback: T): Promise<T> => { try { return await f(); } catch { return fallback; } };

/**
 * Phase 8: the notification inbox, sending documents by e-mail / WhatsApp (always a person's
 * click, with the PDF attached and every send logged), smart alerts per role, dashboard
 * insights and the daily digest.
 */
@Injectable()
export class EngageService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger('Engage');
  private timer: NodeJS.Timeout | null = null;
  private lastDigest: string | null = null;

  constructor(
    private readonly prisma: PrismaService, private readonly engine: DocEngineService, private readonly pdf: DocPdfService,
    private readonly gateway: MessagingGateway, private readonly audit: AuditService, private readonly finance: FinanceService,
    private readonly sales: SalesService, private readonly purchase: PurchaseService, private readonly rental: RentalService, private readonly service: ServiceService,
  ) {}

  onModuleInit() {
    if ((process.env.DIGEST_JOB ?? 'on') !== 'off' && process.env.NODE_ENV !== 'test') {
      this.timer = setInterval(() => void this.tick(), 30 * 60 * 1000);
      this.timer.unref?.();
    }
  }
  onModuleDestroy() { if (this.timer) clearInterval(this.timer); }

  // ── inbox ───────────────────────────────────────────────────────────────
  async inbox(userId: string, opts: { unread?: boolean; take?: number; before?: string }) {
    const now = new Date();
    const where: Prisma.NotificationWhereInput = {
      userId, channel: 'IN_APP', ...(opts.unread ? { readAt: null } : {}),
      OR: [{ snoozeUntil: null }, { snoozeUntil: { lte: now } }],
      ...(opts.before ? { createdAt: { lt: new Date(opts.before) } } : {}),
    };
    const [items, unread] = await Promise.all([
      this.prisma.notification.findMany({ where, orderBy: { createdAt: 'desc' }, take: Math.min(opts.take ?? 30, 100), select: { id: true, title: true, body: true, href: true, module: true, category: true, priority: true, readAt: true, createdAt: true } }),
      this.unread(userId),
    ]);
    return { items, unread };
  }

  unread(userId: string) {
    const now = new Date();
    return this.prisma.notification.count({ where: { userId, channel: 'IN_APP', readAt: null, OR: [{ snoozeUntil: null }, { snoozeUntil: { lte: now } }] } });
  }

  async read(userId: string, id: string | 'all') {
    const r = await this.prisma.notification.updateMany({ where: { userId, readAt: null, ...(id === 'all' ? {} : { id }) }, data: { readAt: new Date() } });
    return { updated: r.count, unread: await this.unread(userId) };
  }

  async snooze(userId: string, id: string, hours: number) {
    const r = await this.prisma.notification.updateMany({ where: { userId, id }, data: { snoozeUntil: new Date(Date.now() + hours * 3600_000) } });
    if (!r.count) throw notFound('Notification');
    return { snoozedHours: hours };
  }

  async prefs(userId: string) {
    return (await this.prisma.notificationPreference.findUnique({ where: { userId } })) ?? { userId, urgentEnabled: true, approvalsEnabled: true, tasksEnabled: true, remindersEnabled: true, infoEnabled: true, dailySummary: false };
  }
  async setPrefs(userId: string, p: { dailySummary?: boolean; remindersEnabled?: boolean; infoEnabled?: boolean }) {
    const data = { dailySummary: p.dailySummary, remindersEnabled: p.remindersEnabled, infoEnabled: p.infoEnabled };
    return this.prisma.notificationPreference.upsert({ where: { userId }, update: data, create: { userId, ...data } });
  }

  // ── send a document ─────────────────────────────────────────────────────
  private async sendable(ctx: Ctx, type: string, id: string) {
    this.engine.assertCan(ctx, type, 'print');
    const doc = await this.engine.load(this.prisma, ctx, id, type);
    if (!['SUBMITTED', 'APPROVED', 'CLOSED'].includes(doc.status) || (doc.status === 'SUBMITTED' && !['QTN', 'PI', 'SQ', 'RQ'].includes(type))) {
      throw new BusinessError(doc.status === 'CANCELLED' ? 'A cancelled document cannot be sent.' : 'Approve the document before sending it.');
    }
    if (!finalPrintAllowed({ docType: doc.docType, einvoiceApplicable: ctx.company.einvoiceApplicable, buyerGstin: doc.partyGstin, irn: doc.irn })) {
      throw new BusinessError('Generate the IRN first: only the final e-invoice copy can be sent to the customer.');
    }
    return doc;
  }

  async sendDefaults(ctx: Ctx, type: string, id: string) {
    const doc = await this.sendable(ctx, type, id);
    const party = doc.customerId
      ? await this.prisma.customer.findUnique({ where: { id: doc.customerId }, select: { email: true, phone: true, companyName: true, contacts: { select: { name: true, email: true, mobile: true, phone: true, isPrimary: true }, orderBy: { isPrimary: 'desc' }, take: 10 } } })
      : doc.vendorId ? await this.prisma.vendor.findUnique({ where: { id: doc.vendorId }, select: { email: true, phone: true, mobile: true, contactPerson: true, companyName: true } }) : null;
    const contacts = (party as { contacts?: { name: string; email: string | null; mobile: string | null; phone?: string | null }[] } | null)?.contacts ?? [];
    const dData = (doc.data as Record<string, unknown> | null) ?? {};
    const docEmail = typeof dData.email === 'string' ? dData.email.trim() : '';
    const docPhone = typeof dData.phone === 'string' ? dData.phone.trim() : typeof dData.buyerPhone === 'string' ? dData.buyerPhone.trim() : '';
    const msg = (ch: 'EMAIL' | 'WHATSAPP') => docMessage({ docLabel: DOC_TYPES[type]?.label ?? type, docNo: doc.docNo, docDate: iso(doc.docDate)!, party: doc.partyName, amount: doc.grandTotal.toString(), dueDate: iso(doc.dueDate), company: ctx.company.tradeName ?? ctx.company.legalName }, ch);
    const [modes, history, recentSends, customers, customerContacts, vendors, employees] = await Promise.all([
      this.gateway.getModes(),
      this.prisma.notification.findMany({ where: { entityType: `Doc:${type}`, entityId: id, channel: { in: ['EMAIL', 'WHATSAPP'] } }, orderBy: { createdAt: 'desc' }, take: 10, select: { id: true, channel: true, title: true, status: true, error: true, createdAt: true } }),
      this.prisma.notification.findMany({ where: { channel: { in: ['EMAIL', 'WHATSAPP'] }, status: 'SENT' }, orderBy: { createdAt: 'desc' }, take: 100, select: { channel: true, title: true, createdAt: true } }),
      this.prisma.customer.findMany({ where: { isActive: true }, select: { id: true, companyName: true, email: true, phone: true }, orderBy: { companyName: 'asc' }, take: 400 }),
      this.prisma.customerContact.findMany({ select: { id: true, name: true, designation: true, email: true, mobile: true, phone: true, customer: { select: { companyName: true } } }, orderBy: { isPrimary: 'desc' }, take: 500 }),
      this.prisma.vendor.findMany({ where: { isActive: true }, select: { id: true, companyName: true, contactPerson: true, email: true, phone: true, mobile: true }, orderBy: { companyName: 'asc' }, take: 300 }),
      this.prisma.employee.findMany({ where: { isActive: true }, select: { id: true, firstName: true, lastName: true, designation: true, email: true, phone: true }, orderBy: { firstName: 'asc' }, take: 200 }),
    ]);

    type DirectoryItem = {
      key: string;
      name: string;
      sub: string | null;
      email: string | null;
      phone: string | null;
      source: 'party' | 'whatsapp' | 'recent' | 'customer' | 'vendor' | 'staff';
      lastAt?: string | null;
    };

    const directory: DirectoryItem[] = [];
    const byPhone = new Map<string, DirectoryItem>();
    const byEmail = new Map<string, DirectoryItem>();
    const normPhone = (p?: string | null) => {
      if (!p) return '';
      const d = p.replace(/\D/g, '');
      return d.length >= 10 ? d.slice(-10) : d;
    };
    const pushDir = (item: DirectoryItem) => {
      const email = item.email?.trim() || null;
      const phone = item.phone?.trim() || null;
      if (!email && !phone) return;
      const np = normPhone(phone);
      const ne = email?.toLowerCase() ?? '';
      const existing = (np ? byPhone.get(np) : undefined) ?? (ne ? byEmail.get(ne) : undefined);
      if (existing) {
        if (!existing.email && email) { existing.email = email; byEmail.set(ne, existing); }
        if (!existing.phone && phone) { existing.phone = phone; byPhone.set(np, existing); }
        if (!existing.lastAt && item.lastAt) existing.lastAt = item.lastAt;
        if (existing.name === existing.phone && item.name && item.name !== phone) existing.name = item.name;
        if (!existing.sub && item.sub) existing.sub = item.sub;
        return;
      }
      const clean = { ...item, email, phone };
      directory.push(clean);
      if (np) byPhone.set(np, clean);
      if (ne) byEmail.set(ne, clean);
    };

    // 1. Current document's party contacts first
    for (const [i, c] of contacts.entries()) {
      pushDir({ key: `party-${i}`, name: c.name, sub: party?.companyName ?? null, email: c.email, phone: c.mobile ?? c.phone ?? null, source: 'party' });
    }
    if (party?.companyName) {
      const vParty = party as { contactPerson?: string | null; mobile?: string | null };
      pushDir({
        key: 'party-main',
        name: vParty.contactPerson ? `${vParty.contactPerson} (${party.companyName})` : party.companyName,
        sub: 'Document party',
        email: party.email ?? docEmail,
        phone: vParty.mobile ?? party.phone ?? docPhone,
        source: 'party',
      });
    }

    // 2. Synced WhatsApp contacts & chat history (ordered by latest chat first)
    let waContacts = this.gateway.getWhatsappContacts();
    if (!waContacts.length && this.gateway.isWhatsappSessionConnected()) {
      waContacts = await this.gateway.syncWhatsappContacts();
    }
    for (const w of waContacts) {
      pushDir({
        key: `wa-${w.phone}`,
        name: w.name,
        sub: w.lastChatAt ? 'WhatsApp chat' : 'WhatsApp contact',
        email: null,
        phone: `+${w.phone}`,
        source: 'whatsapp',
        lastAt: w.lastChatAt ? new Date(w.lastChatAt).toISOString() : null,
      });
    }

    // 3. Previously sent recipients from notification history
    for (const [i, n] of recentSends.entries()) {
      const m = /(?:sent to|opened in .*? for)\s+([^()]+?)(?:\s*\(|$)/i.exec(n.title);
      const rawTarget = m?.[1]?.trim();
      if (!rawTarget) continue;
      for (const part of rawTarget.split(',').map((s) => s.trim()).filter(Boolean)) {
        const isMail = part.includes('@');
        pushDir({
          key: `recent-${i}-${part}`,
          name: part,
          sub: 'Shared recently',
          email: isMail ? part : null,
          phone: !isMail ? part : null,
          source: 'recent',
          lastAt: n.createdAt.toISOString(),
        });
      }
    }

    // 4. Customer contacts & customers directory
    for (const c of customerContacts) {
      pushDir({
        key: `cc-${c.id}`,
        name: c.name,
        sub: [c.customer.companyName, c.designation].filter(Boolean).join(' · ') || null,
        email: c.email,
        phone: c.mobile ?? c.phone,
        source: 'customer',
      });
    }
    for (const c of customers) {
      pushDir({ key: `cust-${c.id}`, name: c.companyName, sub: 'Customer', email: c.email, phone: c.phone, source: 'customer' });
    }

    // 5. Vendors directory
    for (const v of vendors) {
      pushDir({
        key: `vend-${v.id}`,
        name: v.contactPerson ? `${v.contactPerson} · ${v.companyName}` : v.companyName,
        sub: 'Vendor',
        email: v.email,
        phone: v.mobile ?? v.phone,
        source: 'vendor',
      });
    }

    // 6. Staff / employees
    for (const e of employees) {
      pushDir({
        key: `emp-${e.id}`,
        name: `${e.firstName} ${e.lastName}`.trim(),
        sub: e.designation || 'Staff',
        email: e.email,
        phone: e.phone,
        source: 'staff',
      });
    }

    return {
      email: party?.email ?? contacts.find((c) => c.email)?.email ?? docEmail,
      phone: contacts.find((c) => c.mobile)?.mobile ?? party?.phone ?? docPhone,
      contacts,
      directory,
      emailMsg: msg('EMAIL'),
      whatsappMsg: msg('WHATSAPP'),
      modes,
      history,
    };
  }

  async send(ctx: Ctx, type: string, id: string, b: { channel: 'EMAIL' | 'WHATSAPP'; to: string; cc?: string; subject?: string; message: string; attachPdf?: boolean; deliveryMethod?: 'AUTO' | 'WA_WEB' | 'MAILTO' | 'GMAIL_WEB' | 'OUTLOOK_WEB' }) {
    const doc = await this.sendable(ctx, type, id);
    let to: string[];
    let ccList: string[] | undefined;
    if (b.channel === 'EMAIL') {
      const l = emailList(b.to);
      if (l.bad || !l.ok.length) throw new BusinessError(l.bad ? `"${l.bad}" is not a valid e-mail address.` : 'Enter the e-mail address.');
      to = l.ok;
      if (b.cc?.trim()) {
        const c = emailList(b.cc);
        if (c.bad) throw new BusinessError(`"${c.bad}" is not a valid CC e-mail address.`);
        ccList = c.ok;
      }
    } else {
      const n = waNumber(b.to);
      if (!n) throw new BusinessError('Enter a mobile number with WhatsApp (10 digits, or with country code).');
      to = [n];
    }

    const subj = b.subject || `${DOC_TYPES[type]?.label} ${doc.docNo}`;
    if (b.channel === 'WHATSAPP' && b.deliveryMethod === 'WA_WEB') {
      const waUrl = `https://wa.me/${to[0]}?text=${encodeURIComponent(b.message)}`;
      await this.prisma.notification.create({
        data: {
          userId: ctx.user.id, channel: 'WHATSAPP', title: `${doc.docNo} opened in WhatsApp Web for ${to[0]}`, body: b.message.slice(0, 2000),
          module: DOC_TYPES[type]?.module ?? null, entityType: `Doc:${type}`, entityId: id, href: null, category: 'INFORMATION',
          status: 'SENT', sentAt: new Date(),
        },
      });
      await this.audit.log({ actorId: ctx.user.id, module: DOC_TYPES[type]?.module ?? 'documents', action: 'SEND_WHATSAPP', entityType: `Doc:${type}`, entityId: id, after: { to, ok: true, mode: 'whatsapp_web' } });
      return { ok: true, mode: 'whatsapp_web', to, messageId: null, waUrl };
    }

    if (b.channel === 'EMAIL' && b.deliveryMethod === 'MAILTO') {
      const qs = new URLSearchParams({ subject: subj, body: b.message });
      if (ccList?.length) qs.set('cc', ccList.join(','));
      const mailtoUrl = `mailto:${to.join(',')}?${qs.toString()}`;
      await this.prisma.notification.create({
        data: {
          userId: ctx.user.id, channel: 'EMAIL', title: `${doc.docNo} opened in email client for ${to.join(', ')}`, body: b.message.slice(0, 2000),
          module: DOC_TYPES[type]?.module ?? null, entityType: `Doc:${type}`, entityId: id, href: null, category: 'INFORMATION',
          status: 'SENT', sentAt: new Date(),
        },
      });
      await this.audit.log({ actorId: ctx.user.id, module: DOC_TYPES[type]?.module ?? 'documents', action: 'SEND_EMAIL', entityType: `Doc:${type}`, entityId: id, after: { to, ok: true, mode: 'mailto' } });
      return { ok: true, mode: 'mailto', to, messageId: null, mailtoUrl };
    }

    if (b.channel === 'EMAIL' && b.deliveryMethod === 'GMAIL_WEB') {
      const qs = new URLSearchParams({ view: 'cm', fs: '1', to: to.join(','), su: subj, body: b.message });
      if (ccList?.length) qs.set('cc', ccList.join(','));
      const gmailUrl = `https://mail.google.com/mail/?${qs.toString()}`;
      await this.prisma.notification.create({
        data: {
          userId: ctx.user.id, channel: 'EMAIL', title: `${doc.docNo} opened in Gmail for ${to.join(', ')}`, body: b.message.slice(0, 2000),
          module: DOC_TYPES[type]?.module ?? null, entityType: `Doc:${type}`, entityId: id, href: null, category: 'INFORMATION',
          status: 'SENT', sentAt: new Date(),
        },
      });
      await this.audit.log({ actorId: ctx.user.id, module: DOC_TYPES[type]?.module ?? 'documents', action: 'SEND_EMAIL', entityType: `Doc:${type}`, entityId: id, after: { to, ok: true, mode: 'gmail_web' } });
      return { ok: true, mode: 'gmail_web', to, messageId: null, gmailUrl };
    }

    if (b.channel === 'EMAIL' && b.deliveryMethod === 'OUTLOOK_WEB') {
      const qs = new URLSearchParams({ to: to.join(','), subject: subj, body: b.message });
      if (ccList?.length) qs.set('cc', ccList.join(','));
      const outlookUrl = `https://outlook.office.com/mail/deeplink/compose?${qs.toString()}`;
      await this.prisma.notification.create({
        data: {
          userId: ctx.user.id, channel: 'EMAIL', title: `${doc.docNo} opened in Outlook Web for ${to.join(', ')}`, body: b.message.slice(0, 2000),
          module: DOC_TYPES[type]?.module ?? null, entityType: `Doc:${type}`, entityId: id, href: null, category: 'INFORMATION',
          status: 'SENT', sentAt: new Date(),
        },
      });
      await this.audit.log({ actorId: ctx.user.id, module: DOC_TYPES[type]?.module ?? 'documents', action: 'SEND_EMAIL', entityType: `Doc:${type}`, entityId: id, after: { to, ok: true, mode: 'outlook_web' } });
      return { ok: true, mode: 'outlook_web', to, messageId: null, outlookUrl };
    }

    const file = b.attachPdf === false ? null : await this.pdf.render(ctx, type, id);
    const attachment = file ? { filename: file.fileName, content: file.buffer, contentType: 'application/pdf' } : undefined;
    const r = b.channel === 'EMAIL'
      ? await this.gateway.email({ to, cc: ccList, subject: subj, text: b.message, replyTo: ctx.company.email ?? undefined, attachments: attachment ? [attachment] : [] })
      : await this.gateway.whatsapp({ to: to[0]!, text: b.message, document: attachment });
    await this.prisma.notification.create({
      data: {
        userId: ctx.user.id, channel: b.channel, title: `${doc.docNo} sent to ${to.join(', ')}${r.mode === 'sandbox' ? ' (sandbox)' : ''}`, body: b.message.slice(0, 2000),
        module: DOC_TYPES[type]?.module ?? null, entityType: `Doc:${type}`, entityId: id, href: null, category: 'INFORMATION',
        status: r.ok ? 'SENT' : 'FAILED', error: r.error ?? null, sentAt: r.ok ? new Date() : null,
      },
    });
    await this.audit.log({ actorId: ctx.user.id, module: DOC_TYPES[type]?.module ?? 'documents', action: `SEND_${b.channel}`, entityType: `Doc:${type}`, entityId: id, after: { to, ok: r.ok, mode: r.mode, messageId: r.id, error: r.error ?? null } });
    if (!r.ok) throw new BusinessError(`Not sent: ${r.error}`);
    return { ok: true, mode: r.mode, to, messageId: r.id };
  }

  // ── smart alerts ────────────────────────────────────────────────────────
  private async alertInputs(ctx: Ctx): Promise<AlertInputs> {
    const today = todayIst();
    const c = ctx.companyId;
    const [overdue, appr, svc, warranty, bills] = await Promise.all([
      this.prisma.doc.findMany({ where: { companyId: c, docType: { in: ['TI', 'DN'] }, status: { in: LIVE }, balanceDue: { gt: 0 }, dueDate: { lt: d0(today) } }, select: { dueDate: true, balanceDue: true } }),
      this.prisma.doc.findMany({ where: { companyId: c, status: 'SUBMITTED' }, select: { updatedAt: true } }),
      this.prisma.doc.findMany({ where: { companyId: c, docType: 'ST', status: 'APPROVED', OR: [{ stage: null }, { stage: { in: ['OPEN', 'ASSIGNED'] } }] }, select: { docDate: true, data: true } }),
      this.prisma.machine.count({ where: { warrantyEnd: { gte: d0(today), lte: d0(addDays(today, 30)) } } }),
      this.prisma.doc.findMany({ where: { companyId: c, docType: 'PB', status: { in: LIVE }, balanceDue: { gt: 0 }, dueDate: { lte: d0(addDays(today, 7)) } }, select: { balanceDue: true } }),
    ]);
    const [follow, reorder, rent, amc] = await Promise.all([
      safe(async () => (await this.sales.followUps(ctx, {})).length, 0),
      safe(async () => (await this.purchase.reorder(ctx)).length, 0),
      safe(async () => { const d = await this.rental.dueList(ctx); return (d as { rows: { periods: unknown[] }[] }).rows.reduce((n, r) => n + r.periods.length, 0); }, 0),
      safe(() => this.service.amcDue(ctx, 7), { visits: [], renewals: [] }),
    ]);
    return {
      today,
      overdueInvoices: overdue.map((d) => ({ due: iso(d.dueDate)!, balance: d.balanceDue.toString() })),
      followUpsDue: follow, approvalsWaiting: appr.map((a) => ({ since: iso(a.updatedAt)! })), reorderItems: reorder, rentPeriodsDue: rent,
      amcVisitsDue: amc.visits.length, amcRenewals: amc.renewals.length,
      serviceOpen: svc.map((s) => ({ priority: String((s.data as Record<string, unknown> | null)?.priority ?? 'NORMAL'), since: iso(s.docDate)! })),
      warrantyEndingSoon: warranty, billsDueThisWeek: bills.map((b) => ({ balance: b.balanceDue.toString() })),
    };
  }

  async alerts(ctx: Ctx): Promise<Alert[]> {
    return visibleAlerts(buildAlerts(await this.alertInputs(ctx)), ctx.user.permissions, ctx.user.roleCode === 'SUPER_ADMIN');
  }

  // ── dashboard insights ──────────────────────────────────────────────────
  async insights(ctx: Ctx) {
    const can = (p: string) => ctx.user.roleCode === 'SUPER_ADMIN' || ctx.user.permissions.includes(p);
    const today = todayIst();
    const out: Record<string, unknown> = { asOf: today };
    if (can('billing:view') || can('finance:view') || can('sales:view')) {
      const start = `${Number(today.slice(0, 4)) - 1}-${today.slice(5, 7)}-01`;
      const docs = await this.prisma.doc.findMany({ where: { companyId: ctx.companyId, docType: { in: ['TI', 'CN'] }, status: { in: LIVE }, docDate: { gte: d0(start) }, OR: [{ kind: null }, { kind: { notIn: ['OPENING', 'LEGACY'] } }] }, select: { docType: true, docDate: true, taxableTotal: true, kind: true, customerId: true, partyName: true } });
      const months: { month: string; sales: string; rent: string; service: string }[] = [];
      for (let i = 12; i >= 0; i--) {
        const d = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1 - i, 1));
        const key = d.toISOString().slice(0, 7);
        const ofMonth = docs.filter((x) => iso(x.docDate)!.startsWith(key));
        const sum = (f: (k: string | null) => boolean) => money2(ofMonth.filter((x) => f(x.kind)).reduce((s, x) => s.add(dec(x.taxableTotal.toString()).mul(x.docType === 'CN' ? -1 : 1)), dec(0)));
        months.push({ month: key, rent: sum((k) => k === 'RENT'), service: sum((k) => k === 'SERVICE' || k === 'AMC'), sales: sum((k) => !['RENT', 'SERVICE', 'AMC'].includes(k ?? '')) });
      }
      out.monthly = months;
      const fyStart = ctx.fy ? ctx.fy.startDate : d0(`${Number(today.slice(0, 4)) - (Number(today.slice(5, 7)) < 4 ? 1 : 0)}-04-01`);
      const top = new Map<string, { name: string; value: ReturnType<typeof dec> }>();
      for (const x of docs) if (x.docDate >= fyStart && x.customerId) { const t = top.get(x.customerId) ?? { name: x.partyName ?? '—', value: dec(0) }; t.value = t.value.add(dec(x.taxableTotal.toString()).mul(x.docType === 'CN' ? -1 : 1)); top.set(x.customerId, t); }
      out.topCustomers = [...top.entries()].sort((a, b) => b[1].value.cmp(a[1].value)).slice(0, 5).map(([id, t]) => ({ id, name: t.name, value: money2(t.value) }));
    }
    if (can('finance:view')) {
      const cash = await this.prisma.journalLine.aggregate({ where: { account: { systemKey: { in: ['BANK', 'CASH'] } }, journal: { companyId: ctx.companyId } }, _sum: { debit: true, credit: true } });
      out.cash = money2(dec(cash._sum.debit?.toString()).sub(dec(cash._sum.credit?.toString())));
      const ag = await this.finance.ageing(ctx, 'CUSTOMER');
      out.receivableAgeing = { buckets: ag.buckets, totals: ag.totals, total: ag.total };
      const pay = await this.finance.ageing(ctx, 'VENDOR');
      out.payable = pay.total;
    }
    if (can('statutory:view')) out.gstPayable = (await this.finance.gstr3b(ctx, today.slice(0, 7))).cashPayable.total;
    if (can('rental:view') || can('machines:view')) {
      const fleet = await this.prisma.machine.groupBy({ by: ['status'], where: { ownershipType: 'RENTAL_FLEET' }, _count: true });
      const total = fleet.reduce((n, f) => n + f._count, 0);
      const rented = fleet.find((f) => f.status === 'RENTED')?._count ?? 0;
      out.fleet = { total, rented, utilisationPct: total ? Math.round((rented / total) * 100) : 0, byStatus: fleet.map((f) => ({ status: f.status, count: f._count })) };
    }
    if (can('service:view')) {
      const st = await this.prisma.doc.groupBy({ by: ['stage'], where: { companyId: ctx.companyId, docType: 'ST', status: 'APPROVED' }, _count: true });
      out.service = st.map((s) => ({ stage: s.stage ?? 'OPEN', count: s._count }));
    }
    return out;
  }

  // ── daily digest ────────────────────────────────────────────────────────
  /** Once a day after 07:30 IST: an in-app digest of each user's alerts; an e-mail too for those who asked. */
  async digest(asUser: { id: string; email: string; roleId: string }, companyId: string) {
    const company = await this.prisma.company.findUniqueOrThrow({ where: { id: companyId } });
    const admin: Ctx = { user: { id: asUser.id, email: asUser.email, roleId: asUser.roleId, roleCode: 'SUPER_ADMIN', permissions: [] }, company, companyId, fy: null };
    const all = buildAlerts(await this.alertInputs(admin));
    if (!all.length) return { users: 0, alerts: 0 };
    const users = await this.prisma.user.findMany({
      where: { status: 'ACTIVE', OR: [{ role: { code: 'SUPER_ADMIN' } }, { companies: { some: { companyId } } }] },
      select: { id: true, email: true, firstName: true, role: { select: { code: true, permissions: { select: { permission: { select: { code: true } } } } } }, notificationPrefs: { select: { dailySummary: true, remindersEnabled: true } } },
    });
    let n = 0;
    for (const u of users) {
      if (u.notificationPrefs?.remindersEnabled === false) continue;
      const mine = visibleAlerts(all, u.role?.permissions.map((p) => p.permission.code) ?? [], u.role?.code === 'SUPER_ADMIN');
      if (!mine.length) continue;
      const body = mine.map((a) => `• ${a.title} — ${a.detail}`).join('\n');
      await this.prisma.notification.create({ data: { userId: u.id, channel: 'IN_APP', title: `Today (${company.code}): ${mine.length} thing(s) need attention`, body, href: '/dashboard', module: 'dashboard', category: 'REMINDERS', priority: mine.some((a) => a.level === 'critical') ? 'HIGH' : 'NORMAL', status: 'SENT', sentAt: new Date() } });
      if (u.notificationPrefs?.dailySummary) {
        const r = await this.gateway.email({ to: [u.email], subject: `Daily summary — ${company.legalName} — ${formatDate(todayIst())}`, text: `Hello ${u.firstName},\n\n${body}\n\nOpen the ERP dashboard for details.` });
        await this.prisma.notification.create({ data: { userId: u.id, channel: 'EMAIL', title: `Daily summary to ${u.email}${r.mode === 'sandbox' ? ' (sandbox)' : ''}`, body, category: 'REMINDERS', status: r.ok ? 'SENT' : 'FAILED', error: r.error ?? null, sentAt: r.ok ? new Date() : null } });
      }
      n++;
    }
    return { users: n, alerts: all.length };
  }

  private async tick() {
    const now = new Date();
    const day = todayIst(now);
    const hm = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(now);
    if (this.lastDigest === day || hm < '07:30') return;
    this.lastDigest = day;
    try {
      const admin = await this.prisma.user.findFirst({ where: { status: 'ACTIVE', role: { code: 'SUPER_ADMIN' } } });
      if (!admin) return;
      for (const c of await this.prisma.company.findMany({ where: { isActive: true } })) {
        const r = await this.digest(admin, c.id);
        await this.audit.log({ actorId: admin.id, module: 'dashboard', action: 'DAILY_DIGEST', entityType: 'Company', entityId: c.id, after: r });
      }
    } catch (e) { this.log.error(`Daily digest failed: ${(e as Error).message}`); }
  }
}
