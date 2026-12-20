import { ForbiddenException, Injectable } from '@nestjs/common';
import { attendanceSummary, leaveDays, todayIst } from '@sumesh/domain';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../../audit/audit.service.js';
import { NotifyService } from '../../core/notify.service.js';
import { SettingsService } from '../../core/settings.service.js';
import { BusinessError, notFound } from '../../core/business-error.js';
import { type Ctx } from '../../core/company-context.js';

const STATUSES = ['PRESENT', 'ABSENT', 'HALF_DAY', 'LEAVE', 'ON_DUTY'] as const;
const d0 = (s: string) => new Date(`${s}T00:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);
const has = (ctx: Ctx, p: string) => ctx.user.roleCode === 'SUPER_ADMIN' || ctx.user.permissions.includes(p);

/** Phase 7 HR basics: daily attendance register, leave requests with approval, monthly summary. */
@Injectable()
export class HrService {
  constructor(private readonly prisma: PrismaService, private readonly settings: SettingsService, private readonly notify: NotifyService, private readonly audit: AuditService) {}

  private async holidays() { return (await this.settings.get('hr.holidays')).split(',').map((s) => s.trim()).filter(Boolean); }

  async attendance(date = todayIst()) {
    const emps = await this.prisma.employee.findMany({ where: { isActive: true }, orderBy: { employeeCode: 'asc' }, select: { id: true, employeeCode: true, firstName: true, lastName: true, designation: true, department: { select: { name: true } } } });
    const recs = await this.prisma.attendanceRecord.findMany({ where: { date: d0(date) } });
    const leaves = await this.prisma.leaveRequest.findMany({ where: { status: 'APPROVED', startDate: { lte: d0(date) }, endDate: { gte: d0(date) } }, select: { employeeId: true, leaveType: true } });
    return {
      date, sunday: d0(date).getUTCDay() === 0, holiday: (await this.holidays()).includes(date), statuses: STATUSES,
      rows: emps.map((e) => {
        const r = recs.find((x) => x.employeeId === e.id);
        const lv = leaves.find((l) => l.employeeId === e.id);
        return { employeeId: e.id, code: e.employeeCode, name: `${e.firstName} ${e.lastName}`.trim(), designation: e.designation, department: e.department?.name ?? null, status: r?.status ?? (lv ? 'LEAVE' : null), onLeave: lv?.leaveType ?? null, notes: r?.notes ?? null };
      }),
    };
  }

  async mark(ctx: Ctx, date: string, entries: { employeeId: string; status: string; notes?: string }[]) {
    if (date > todayIst()) throw new BusinessError('Attendance cannot be marked for a future date.');
    for (const e of entries) if (!STATUSES.includes(e.status as (typeof STATUSES)[number])) throw new BusinessError(`Unknown attendance status ${e.status}.`);
    await this.prisma.$transaction(entries.map((e) => this.prisma.attendanceRecord.upsert({
      where: { employeeId_date: { employeeId: e.employeeId, date: d0(date) } },
      update: { status: e.status, notes: e.notes ?? null }, create: { employeeId: e.employeeId, date: d0(date), status: e.status, notes: e.notes ?? null },
    })));
    await this.audit.log({ actorId: ctx.user.id, module: 'hr', action: 'ATTENDANCE', entityType: 'AttendanceRecord', entityId: date, after: { count: entries.length } });
    return { date, saved: entries.length };
  }

  async monthSummary(month = todayIst().slice(0, 7)) {
    if (!/^\d{4}-\d{2}$/.test(month)) throw new BusinessError('Month must be YYYY-MM.');
    const [y, m] = month.split('-').map(Number) as [number, number];
    const from = d0(`${month}-01`), to = new Date(Date.UTC(y, m, 0));
    const emps = await this.prisma.employee.findMany({ where: { isActive: true }, orderBy: { employeeCode: 'asc' }, select: { id: true, employeeCode: true, firstName: true, lastName: true } });
    const recs = await this.prisma.attendanceRecord.findMany({ where: { date: { gte: from, lte: to } }, select: { employeeId: true, date: true, status: true } });
    const hol = (await this.holidays()).filter((h) => h.startsWith(month));
    let working = 0;
    for (let d = new Date(from); d <= to; d.setUTCDate(d.getUTCDate() + 1)) if (d.getUTCDay() !== 0 && !hol.includes(iso(d))) working++;
    return { month, workingDays: working, holidays: hol, rows: emps.map((e) => ({ employeeId: e.id, code: e.employeeCode, name: `${e.firstName} ${e.lastName}`.trim(), ...attendanceSummary(recs.filter((r) => r.employeeId === e.id).map((r) => ({ date: iso(r.date), status: r.status }))) })) };
  }

  async leaves(ctx: Ctx, status?: string) {
    const me = await this.prisma.user.findUnique({ where: { id: ctx.user.id }, select: { employeeId: true } });
    const all = has(ctx, 'hr:approve') || has(ctx, 'hr:view');
    const rows = await this.prisma.leaveRequest.findMany({
      where: { ...(status ? { status: status as 'PENDING' } : {}), ...(all ? {} : { employeeId: me?.employeeId ?? '—' }) },
      include: { employee: { select: { employeeCode: true, firstName: true, lastName: true } } }, orderBy: { startDate: 'desc' }, take: 200,
    });
    return rows.map((r) => ({ id: r.id, employeeId: r.employeeId, employee: `${r.employee.firstName} ${r.employee.lastName}`.trim(), code: r.employee.employeeCode, leaveType: r.leaveType, from: iso(r.startDate), to: iso(r.endDate), days: r.days, reason: r.reason, status: r.status, decidedAt: r.decidedAt }));
  }

  async applyLeave(ctx: Ctx, b: { employeeId?: string; leaveType: string; from: string; to: string; halfDay?: boolean; reason?: string }) {
    const me = await this.prisma.user.findUnique({ where: { id: ctx.user.id }, select: { employeeId: true } });
    const employeeId = b.employeeId && b.employeeId !== me?.employeeId ? b.employeeId : me?.employeeId;
    if (!employeeId) throw new BusinessError('Your login is not linked to an employee record; HR can apply for you.');
    if (employeeId !== me?.employeeId && !has(ctx, 'hr:create')) throw new ForbiddenException('Only HR can apply leave for someone else.');
    let days: number;
    try { days = leaveDays(b.from, b.to, { holidays: await this.holidays(), halfDay: b.halfDay }); } catch (e) { throw new BusinessError((e as Error).message); }
    if (days <= 0) throw new BusinessError('Those dates are all Sundays or holidays.');
    const clash = await this.prisma.leaveRequest.findFirst({ where: { employeeId, status: { in: ['PENDING', 'APPROVED'] }, startDate: { lte: d0(b.to) }, endDate: { gte: d0(b.from) } } });
    if (clash) throw new BusinessError(`Leave already applied from ${iso(clash.startDate)} to ${iso(clash.endDate)}.`);
    const fyStart = `${Number(b.from.slice(0, 4)) - (Number(b.from.slice(5, 7)) < 4 ? 1 : 0)}-04-01`;
    const taken = await this.prisma.leaveRequest.aggregate({ where: { employeeId, status: { in: ['PENDING', 'APPROVED'] }, leaveType: { not: 'UNPAID' }, startDate: { gte: d0(fyStart) } }, _sum: { days: true } });
    const allowed = Number(await this.settings.get('hr.leavePerYear'));
    if (b.leaveType !== 'UNPAID' && (taken._sum.days ?? 0) + days > allowed) throw new BusinessError(`Only ${allowed - (taken._sum.days ?? 0)} paid leave day(s) left this year; apply the rest as unpaid.`);
    const r = await this.prisma.leaveRequest.create({ data: { employeeId, leaveType: b.leaveType, startDate: d0(b.from), endDate: d0(b.to), days, reason: b.reason ?? null } });
    await this.prisma.$transaction((tx) => this.notify.toRoles(tx, ['HR_MANAGER'], { title: 'Leave request', body: `${days} day(s) from ${b.from}`, href: '/hr/leaves', module: 'hr' }, ctx.companyId));
    return { id: r.id, days };
  }

  async decide(ctx: Ctx, id: string, approve: boolean) {
    const r = await this.prisma.leaveRequest.findUnique({ where: { id }, include: { employee: { select: { id: true } } } });
    if (!r) throw notFound('Leave request');
    if (r.status !== 'PENDING') throw new BusinessError(`This request is already ${r.status.toLowerCase()}.`);
    const me = await this.prisma.user.findUnique({ where: { id: ctx.user.id }, select: { employeeId: true } });
    if (me?.employeeId === r.employeeId) throw new BusinessError('You cannot approve your own leave.');
    const status = approve ? 'APPROVED' : 'REJECTED';
    await this.prisma.$transaction(async (tx) => {
      await tx.leaveRequest.update({ where: { id }, data: { status, decidedById: ctx.user.id, decidedAt: new Date() } });
      if (approve) {
        for (let d = new Date(r.startDate); d <= r.endDate; d.setUTCDate(d.getUTCDate() + 1)) {
          if (d.getUTCDay() === 0) continue;
          await tx.attendanceRecord.upsert({ where: { employeeId_date: { employeeId: r.employeeId, date: new Date(d) } }, update: { status: 'LEAVE', notes: r.leaveType }, create: { employeeId: r.employeeId, date: new Date(d), status: 'LEAVE', notes: r.leaveType } });
        }
      }
      const u = await tx.user.findFirst({ where: { employeeId: r.employeeId }, select: { id: true } });
      if (u) await this.notify.toUsers(tx, [u.id], { title: `Leave ${status.toLowerCase()}`, body: `${iso(r.startDate)} to ${iso(r.endDate)} (${r.days} day(s))`, href: '/hr/leaves', module: 'hr' });
    });
    await this.audit.log({ actorId: ctx.user.id, module: 'hr', action: `LEAVE_${status}`, entityType: 'LeaveRequest', entityId: id, after: { status } });
    return { id, status };
  }
}
