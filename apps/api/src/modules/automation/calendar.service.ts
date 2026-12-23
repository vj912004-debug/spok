import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { type Ctx } from '../../core/company-context.js';
import { BusinessError, notFound } from '../../core/business-error.js';
import { AutomationConfigService } from './automation-config.service.js';
import { MessagingGateway } from '../engage/messaging.gateway.js';
import { waNumber } from '@sumesh/domain';

@Injectable()
export class CalendarReminderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cfg: AutomationConfigService,
    private readonly gateway: MessagingGateway,
  ) {}

  list(ctx: Ctx, opts?: { from?: string; to?: string; scope?: string }) {
    const startFilter = opts?.from || opts?.to
      ? {
          ...(opts.from ? { gte: new Date(opts.from) } : {}),
          ...(opts.to ? { lte: new Date(opts.to) } : {}),
        }
      : undefined;
    return this.prisma.officeCalendarEvent.findMany({
      where: {
        status: { not: 'CANCELLED' },
        ...(startFilter ? { startAt: startFilter } : {}),
        ...(opts?.scope === 'mine' ? { organizerId: ctx.user.id } : {}),
      },
      orderBy: { startAt: 'asc' },
      take: 150,
    });
  }

  async availability(employeeUserId: string, dateIso: string) {
    const dayStart = new Date(`${dateIso}T00:00:00+05:30`);
    const dayEnd = new Date(`${dateIso}T23:59:59+05:30`);
    const [events, leaves] = await Promise.all([
      this.prisma.officeCalendarEvent.findMany({
        where: { organizerId: employeeUserId, status: 'SCHEDULED', startAt: { gte: dayStart, lte: dayEnd } },
        select: { id: true, title: true, startAt: true, endAt: true },
        orderBy: { startAt: 'asc' },
      }),
      this.prisma.leaveRequest.findMany({
        where: { status: 'APPROVED', fromDate: { lte: dayEnd }, toDate: { gte: dayStart }, employee: { user: { id: employeeUserId } } },
        select: { id: true, leaveType: true },
      }),
    ]);
    return { date: dateIso, onLeave: leaves.length > 0, busySlots: events };
  }

  /** Parses natural-language reminders like "Remind me tomorrow at 11 AM to follow up with ABC Industries regarding payment". */
  parseNaturalReminder(text: string): { title: string; startAt: Date; partyQuery: string | null } {
    const clean = text.trim();
    const nowIst = new Date(Date.now() + 5.5 * 3600_000);
    const baseDate = new Date(Date.UTC(nowIst.getUTCFullYear(), nowIst.getUTCMonth(), nowIst.getUTCDate()));
    if (/\btomorrow\b/i.test(clean)) baseDate.setUTCDate(baseDate.getUTCDate() + 1);
    else if (/\bnext week\b/i.test(clean)) baseDate.setUTCDate(baseDate.getUTCDate() + 7);

    let hour = 10;
    let minute = 0;
    const tm = /\bat\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i.exec(clean);
    if (tm?.[1]) {
      hour = Number(tm[1]);
      minute = Number(tm[2] ?? '0');
      const mer = (tm[3] ?? '').toLowerCase();
      if (mer === 'pm' && hour < 12) hour += 12;
      if (mer === 'am' && hour === 12) hour = 0;
    }
    const isoDate = baseDate.toISOString().slice(0, 10);
    const startAt = new Date(`${isoDate}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00+05:30`);
    const withMatch = /\bwith\s+([A-Za-z0-9 &.-]{2,40}?)(?:\s+(?:regarding|for|about|on)\b|$)/i.exec(clean);
    const title = clean.replace(/^remind\s+me\s+/i, '').trim() || 'Follow-up reminder';
    return { title: title[0]!.toUpperCase() + title.slice(1), startAt, partyQuery: withMatch?.[1]?.trim() ?? null };
  }

  async create(ctx: Ctx, body: {
    naturalText?: string;
    title?: string;
    description?: string;
    location?: string;
    startAt?: string;
    endAt?: string;
    recurrence?: string;
    reminderMinutes?: number;
    reminderChannel?: 'IN_APP' | 'WHATSAPP' | 'EMAIL';
    linkedDocType?: string;
    linkedDocId?: string;
    syncExternal?: boolean;
  }) {
    let title = body.title?.trim() ?? '';
    let startAt = body.startAt ? new Date(body.startAt) : new Date(Date.now() + 3600_000);
    let linkedPartyType: string | null = null;
    let linkedPartyId: string | null = null;

    if (body.naturalText?.trim()) {
      const parsed = this.parseNaturalReminder(body.naturalText);
      if (!title) title = parsed.title;
      if (!body.startAt) startAt = parsed.startAt;
      if (parsed.partyQuery) {
        const cust = await this.prisma.customer.findFirst({ where: { companyName: { contains: parsed.partyQuery, mode: 'insensitive' } }, select: { id: true } });
        if (cust) { linkedPartyType = 'CUSTOMER'; linkedPartyId = cust.id; }
      }
    }

    if (!title) throw new BusinessError('Reminder/event title is required.');
    if (Number.isNaN(startAt.getTime())) throw new BusinessError('Invalid start date/time.');
    const endAt = body.endAt ? new Date(body.endAt) : new Date(startAt.getTime() + 30 * 60_000);

    let externalId: string | null = null;
    let provider = 'erp';
    if (body.syncExternal) {
      const gcal = await this.syncToGoogleCalendar({ title, description: body.description, startAt, endAt });
      if (gcal) { externalId = gcal; provider = 'google'; }
    }

    return this.prisma.officeCalendarEvent.create({
      data: {
        provider,
        externalId,
        title,
        description: body.description?.trim() ?? null,
        location: body.location?.trim() ?? null,
        startAt,
        endAt,
        recurrence: body.recurrence ?? 'NONE',
        organizerId: ctx.user.id,
        linkedDocType: body.linkedDocType ?? null,
        linkedDocId: body.linkedDocId ?? null,
        linkedPartyType,
        linkedPartyId,
        reminderMinutes: Number(body.reminderMinutes ?? 30),
        reminderChannel: body.reminderChannel ?? 'IN_APP',
      },
    });
  }

  private async syncToGoogleCalendar(ev: { title: string; description?: string; startAt: Date; endAt: Date }): Promise<string | null> {
    const g = await this.cfg.getRaw('google_calendar');
    const gmailFallback = !g.refreshToken ? await this.cfg.getRaw('gmail') : g;
    const clientId = gmailFallback.clientId || process.env.GOOGLE_CLIENT_ID || '';
    const clientSecret = gmailFallback.clientSecret || process.env.GOOGLE_CLIENT_SECRET || '';
    const refreshToken = gmailFallback.refreshToken || process.env.GOOGLE_REFRESH_TOKEN || '';
    if (!clientId || !clientSecret || !refreshToken) return null;

    const tokRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: 'refresh_token' }),
    });
    const tokJson = (await tokRes.json()) as { access_token?: string };
    if (!tokRes.ok || !tokJson.access_token) return null;

    const calId = encodeURIComponent(g.calendarId || 'primary');
    const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${calId}/events`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokJson.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        summary: ev.title,
        description: ev.description || '',
        start: { dateTime: ev.startAt.toISOString() },
        end: { dateTime: ev.endAt.toISOString() },
      }),
    });
    const created = (await res.json()) as { id?: string };
    return res.ok && created.id ? created.id : null;
  }

  async updateStatus(id: string, status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED') {
    const row = await this.prisma.officeCalendarEvent.findUnique({ where: { id } });
    if (!row) throw notFound('Calendar event');
    return this.prisma.officeCalendarEvent.update({ where: { id }, data: { status } });
  }

  /** Background dispatcher for due reminders (delivers In-App notifications + optional WhatsApp/Email). */
  async dispatchDueReminders() {
    const now = new Date();
    const soon = new Date(now.getTime() + 60 * 60_000);
    const due = await this.prisma.officeCalendarEvent.findMany({
      where: { status: 'SCHEDULED', reminderSentAt: null, startAt: { lte: soon } },
      take: 50,
    });
    let sent = 0;
    for (const ev of due) {
      const fireAt = ev.startAt.getTime() - ev.reminderMinutes * 60_000;
      if (now.getTime() < fireAt) continue;

      if (ev.organizerId) {
        await this.prisma.notification.create({
          data: {
            userId: ev.organizerId,
            channel: 'IN_APP',
            title: `Reminder: ${ev.title}`,
            body: `Scheduled at ${ev.startAt.toLocaleString('en-IN')}`,
            href: ev.linkedDocId && ev.linkedDocType ? '/automation/calendar' : '/automation/calendar',
            module: 'automation',
            category: 'REMINDERS',
            priority: 'HIGH',
          },
        });
        const organizer = await this.prisma.user.findUnique({
          where: { id: ev.organizerId },
          include: { employee: { select: { phone: true } } },
        });
        if (ev.reminderChannel === 'WHATSAPP' && this.gateway.whatsappMode === 'whatsapp') {
          const phone = waNumber(organizer?.employee?.phone);
          if (phone) await this.gateway.whatsapp({ to: phone, text: `Reminder: ${ev.title} (${ev.startAt.toLocaleString('en-IN')})` }).catch(() => undefined);
        } else if (ev.reminderChannel === 'EMAIL' && organizer?.email) {
          await this.gateway.email({ to: [organizer.email], subject: `Reminder: ${ev.title}`, text: `Reminder for ${ev.title} at ${ev.startAt.toLocaleString('en-IN')}.` }).catch(() => undefined);
        }
      }

      await this.prisma.officeCalendarEvent.update({ where: { id: ev.id }, data: { reminderSentAt: now } });
      sent++;
    }
    return { sent };
  }
}
