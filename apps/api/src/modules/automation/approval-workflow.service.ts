import { todayIst } from '@sumesh/domain';
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../../audit/audit.service.js';
import { BusinessError, notFound } from '../../core/business-error.js';
import { type Ctx } from '../../core/company-context.js';
import { AutomationConfigService } from './automation-config.service.js';
import { CalendarReminderService } from './calendar.service.js';
import { GmailIntegrationService } from './gmail.service.js';
import { MessagingGateway } from '../engage/messaging.gateway.js';

@Injectable()
export class ApprovalWorkflowService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger('AutomationScheduler');
  private timer: NodeJS.Timeout | null = null;
  private lastEmailDigestDate = '';

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly cfg: AutomationConfigService,
    private readonly calendar: CalendarReminderService,
    private readonly gmail: GmailIntegrationService,
    private readonly gateway: MessagingGateway,
  ) {}

  onModuleInit() {
    if (process.env.NODE_ENV === 'test' || !this.cfg.isMasterEnabled()) return;
    this.timer = setInterval(() => void this.tick(), 5 * 60_000);
    this.timer.unref?.();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async tick() {
    try {
      await this.calendar.dispatchDueReminders();
      await this.escalateOverdueTasks();

      // 09:00 IST pending email digest (idempotent once per IST day)
      const nowIst = new Date(Date.now() + 5.5 * 3600_000);
      const dayKey = nowIst.toISOString().slice(0, 10);
      if (nowIst.getUTCHours() === 9 && this.lastEmailDigestDate !== dayKey) {
        this.lastEmailDigestDate = dayKey;
        const gRaw = await this.cfg.getRaw('gmail');
        if (gRaw.enabled === 'true') {
          await this.gmail.pendingReplyDigest(gRaw.digestWhatsappTo || undefined);
        }
      }
    } catch (e) {
      this.log.warn(`Scheduler tick warning: ${(e as Error).message}`);
    }
  }

  // ── AI APPROVAL CENTER ──────────────────────────────────────────────────

  listApprovals(status?: string) {
    return this.prisma.aiApprovalItem.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  createApproval(ctx: Ctx, body: { actionType: string; title: string; summary: string; payload: Record<string, unknown> }) {
    if (!body.title?.trim() || !body.actionType?.trim()) throw new BusinessError('Action type and title are required.');
    return this.prisma.aiApprovalItem.create({
      data: {
        actionType: body.actionType,
        title: body.title.trim(),
        summary: body.summary?.trim() || body.title.trim(),
        payload: body.payload as never,
        status: 'PENDING',
        companyId: ctx.companyId,
        requestedById: ctx.user.id,
      },
    });
  }

  async decideApproval(
    ctx: Ctx,
    id: string,
    decision: 'APPROVED' | 'EDITED_APPROVED' | 'REJECTED' | 'CHANGES_REQUESTED',
    note?: string,
    editedPayload?: Record<string, unknown>,
  ) {
    const item = await this.prisma.aiApprovalItem.findUnique({ where: { id } });
    if (!item) throw notFound('Approval item');
    if (item.status !== 'PENDING' && item.status !== 'CHANGES_REQUESTED') {
      throw new BusinessError(`Item is already ${item.status}.`);
    }

    const finalPayload = editedPayload ? { ...(item.payload as Record<string, unknown>), ...editedPayload } : (item.payload as Record<string, unknown>);
    let executionRef: string | null = null;
    let execError: string | null = null;

    if (decision === 'APPROVED' || decision === 'EDITED_APPROVED') {
      try {
        if (item.actionType === 'EMAIL_SEND') {
          const r = await this.gmail.sendApprovedEmail({
            emailId: finalPayload.emailId as string | undefined,
            to: String(finalPayload.to || ''),
            subject: String(finalPayload.subject || ''),
            body: String(finalPayload.body || ''),
          });
          executionRef = r.id ?? r.mode;
        } else if (item.actionType === 'WHATSAPP_SENSITIVE' || item.actionType === 'WHATSAPP_BULK') {
          const r = await this.gateway.whatsapp({
            to: String(finalPayload.to || ''),
            text: String(finalPayload.body || finalPayload.text || ''),
          });
          if (!r.ok) throw new Error(r.error || 'WhatsApp send failed');
          executionRef = r.id ?? r.mode;
        }
      } catch (e) {
        execError = (e as Error).message;
      }
    }

    const updated = await this.prisma.aiApprovalItem.update({
      where: { id },
      data: {
        status: decision,
        payload: finalPayload as never,
        decidedById: ctx.user.id,
        decisionNote: note ?? null,
        executedAt: decision === 'APPROVED' || decision === 'EDITED_APPROVED' ? new Date() : null,
        executionRef,
        error: execError,
      },
    });

    await this.audit.log({
      actorId: ctx.user.id,
      module: 'automation',
      action: `AI_APPROVAL_${decision}`,
      entityType: 'AiApprovalItem',
      entityId: id,
      after: { actionType: item.actionType, executionRef, error: execError },
    });
    return updated;
  }

  // ── SMART TASKS EXTENSIONS (extends existing UserTask cleanly) ──────────

  async listEnhancedTasks(ctx: Ctx, q?: { department?: string; assigneeId?: string; status?: string }) {
    const canSeeAll = ctx.user.roleCode === 'SUPER_ADMIN' || ctx.user.permissions.includes('users:view') || ctx.user.permissions.includes('hr:view');
    const items = await this.prisma.userTask.findMany({
      where: {
        ...(!canSeeAll ? { assigneeId: ctx.user.id } : q?.assigneeId ? { assigneeId: q.assigneeId } : {}),
        ...(q?.department ? { department: q.department } : {}),
        ...(q?.status ? { status: q.status as never } : {}),
      },
      include: {
        assignee: { select: { id: true, firstName: true, lastName: true, email: true } },
        createdBy: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: [{ dueAt: 'asc' }, { createdAt: 'desc' }],
      take: 200,
    });
    const now = Date.now();
    return items.map((t) => ({
      ...t,
      overdue: Boolean(t.dueAt && t.dueAt.getTime() < now && !['COMPLETED', 'CANCELLED'].includes(t.status)),
    }));
  }

  async createEnhancedTask(
    ctx: Ctx,
    b: {
      title: string;
      description?: string;
      department?: string;
      priority?: string;
      recurrence?: string;
      dueAt?: string;
      assigneeId?: string;
      workerEmployeeId?: string;
      href?: string;
      sourceType?: string;
      sourceRef?: string;
      subtasks?: { title: string; done: boolean }[];
    },
  ) {
    if (!b.title?.trim()) throw new BusinessError('Task title is required.');
    let assigneeId = b.assigneeId || ctx.user.id;
    let sourceRef = b.sourceRef || null;
    if (b.workerEmployeeId) {
      const emp = await this.prisma.employee.findUnique({
        where: { id: b.workerEmployeeId },
        include: { user: { select: { id: true } } },
      });
      if (!emp) throw notFound('Employee / Worker');
      if (emp.user?.id) {
        assigneeId = emp.user.id;
      } else {
        // Worker has no ERP login yet: attach FK to supervisor/creator while scoping task cleanly via sourceRef
        assigneeId = ctx.user.id;
        sourceRef = `emp:${emp.id}`;
      }
    }
    const t = await this.prisma.userTask.create({
      data: {
        title: b.title.trim(),
        description: b.description?.trim() || null,
        department: b.department?.trim() || null,
        priority: b.priority || 'NORMAL',
        recurrence: b.recurrence || 'NONE',
        dueAt: b.dueAt ? new Date(b.dueAt) : null,
        assigneeId,
        createdById: ctx.user.id,
        href: b.href || null,
        sourceType: b.sourceType || (b.workerEmployeeId ? 'WORKER_ASSIGN' : 'MANUAL'),
        sourceRef,
        subtasks: (b.subtasks ?? []) as never,
        comments: [] as never,
      },
      include: { assignee: { select: { id: true, firstName: true, lastName: true, email: true } } },
    });
    await this.audit.log({ actorId: ctx.user.id, module: 'tasks', action: 'TASK_CREATE', entityType: 'UserTask', entityId: t.id, after: { title: t.title, sourceType: t.sourceType, sourceRef } });
    return t;
  }

  /** Unified workboard showing both Office Employees and Factory/Field Workers with live attendance, tasks & shop-floor/service jobs. */
  async employeeWorkerWorkboard(ctx: Ctx) {
    const canSeeAll =
      ctx.user.roleCode === 'SUPER_ADMIN' ||
      ctx.user.permissions.includes('users:view') ||
      ctx.user.permissions.includes('hr:view') ||
      /MANAGER|DIRECTOR/i.test(ctx.user.roleCode);

    const today = todayIst();
    const dayStart = new Date(`${today}T00:00:00.000Z`);
    const dayEnd = new Date(`${today}T23:59:59.999Z`);
    const now = Date.now();
    const workerRe = /production|workshop|factory|shop|floor|worker|helper|welder|fitter|technician|mechanic|electrician|operator|driver|stores|dispatch|assembly|service\s*eng|field/i;

    const [employees, users, attendance, tasks, floorDocs] = await Promise.all([
      this.prisma.employee.findMany({
        where: { isActive: true, ...(!canSeeAll ? { user: { id: ctx.user.id } } : {}) },
        include: {
          department: { select: { name: true } },
          user: { select: { id: true, role: { select: { code: true, name: true } } } },
        },
        orderBy: { firstName: 'asc' },
      }),
      this.prisma.user.findMany({
        where: { status: 'ACTIVE', customerId: null, vendorId: null, employeeId: null, ...(!canSeeAll ? { id: ctx.user.id } : {}) },
        include: { role: { select: { code: true, name: true } } },
        orderBy: { firstName: 'asc' },
      }),
      this.prisma.attendanceRecord.findMany({
        where: { date: { gte: dayStart, lte: dayEnd } },
        select: { employeeId: true, status: true },
      }),
      this.prisma.userTask.findMany({
        where: !canSeeAll ? { OR: [{ assigneeId: ctx.user.id }, { createdById: ctx.user.id }] } : undefined,
        include: {
          assignee: { select: { id: true, firstName: true, lastName: true, email: true } },
        },
        orderBy: [{ dueAt: 'asc' }, { createdAt: 'desc' }],
        take: 400,
      }),
      this.prisma.doc.findMany({
        where: {
          companyId: ctx.companyId,
          docType: { in: ['JC', 'RWK', 'ST', 'SVR', 'PDI', 'MNT'] },
          status: { in: ['DRAFT', 'SUBMITTED', 'APPROVED'] },
        },
        select: { id: true, docType: true, docNo: true, partyName: true, subject: true, status: true, createdById: true, data: true },
        orderBy: { docDate: 'desc' },
        take: 150,
      }),
    ]);

    const attMap = new Map(attendance.map((a) => [a.employeeId, a.status]));
    const docRoute = (dt: string, id: string) => {
      if (dt === 'JC') return `/production/job-cards/${id}`;
      if (dt === 'RWK') return `/production/rework/${id}`;
      if (dt === 'ST') return `/service/tickets/${id}`;
      if (dt === 'SVR') return `/service/visits/${id}`;
      if (dt === 'PDI') return `/rental/pre-dispatch/${id}`;
      return `/rental/maintenance/${id}`;
    };

    type PersonRow = {
      key: string;
      employeeId: string | null;
      userId: string | null;
      name: string;
      code: string | null;
      designation: string | null;
      department: string | null;
      phone: string | null;
      workGroup: 'EMPLOYEE' | 'WORKER';
      hasLogin: boolean;
      attendanceToday: string;
      counts: { pending: number; inProgress: number; completed: number; overdue: number; erpJobs: number };
      tasks: Array<{ id: string; title: string; status: string; priority: string; dueAt: Date | null; overdue: boolean; delayReason: string | null; department: string | null; sourceType: string | null }>;
      erpJobs: Array<{ id: string; docType: string; docNo: string; subject: string | null; partyName: string | null; status: string; href: string }>;
    };

    const people: PersonRow[] = [];
    for (const e of employees) {
      const dept = e.department?.name ?? null;
      const roleCode = e.user?.role.code ?? '';
      const roleName = e.user?.role.name ?? '';
      const isWorker =
        e.employmentType === 'CONTRACT' ||
        workerRe.test([dept, e.designation, roleCode, roleName, e.skills].filter(Boolean).join(' '));
      people.push({
        key: `emp:${e.id}`,
        employeeId: e.id,
        userId: e.user?.id ?? null,
        name: `${e.firstName} ${e.lastName}`.trim(),
        code: e.employeeCode,
        designation: e.designation || roleName || (isWorker ? 'Worker / Technician' : 'Staff'),
        department: dept,
        phone: e.phone,
        workGroup: isWorker ? 'WORKER' : 'EMPLOYEE',
        hasLogin: Boolean(e.user?.id),
        attendanceToday: attMap.get(e.id) ?? 'UNMARKED',
        counts: { pending: 0, inProgress: 0, completed: 0, overdue: 0, erpJobs: 0 },
        tasks: [],
        erpJobs: [],
      });
    }

    for (const u of users) {
      const isWorker = workerRe.test([u.role.code, u.role.name].join(' '));
      people.push({
        key: `usr:${u.id}`,
        employeeId: null,
        userId: u.id,
        name: `${u.firstName} ${u.lastName}`.trim() || u.email,
        code: null,
        designation: u.role.name,
        department: isWorker ? 'Operations' : 'Office',
        phone: null,
        workGroup: isWorker ? 'WORKER' : 'EMPLOYEE',
        hasLogin: true,
        attendanceToday: 'UNMARKED',
        counts: { pending: 0, inProgress: 0, completed: 0, overdue: 0, erpJobs: 0 },
        tasks: [],
        erpJobs: [],
      });
    }

    const byEmpKey = new Map(people.filter((p) => p.employeeId).map((p) => [`emp:${p.employeeId!}`, p]));
    const byUserId = new Map(people.filter((p) => p.userId).map((p) => [p.userId!, p]));

    for (const t of tasks) {
      const target = (t.sourceRef?.startsWith('emp:') ? byEmpKey.get(t.sourceRef) : undefined) ?? byUserId.get(t.assigneeId);
      if (!target) continue;
      const overdue = Boolean(t.dueAt && t.dueAt.getTime() < now && !['COMPLETED', 'CANCELLED'].includes(t.status));
      if (t.status === 'PENDING') target.counts.pending += 1;
      else if (t.status === 'IN_PROGRESS') target.counts.inProgress += 1;
      else if (t.status === 'COMPLETED') target.counts.completed += 1;
      if (overdue) target.counts.overdue += 1;
      target.tasks.push({
        id: t.id,
        title: t.title,
        status: t.status,
        priority: t.priority,
        dueAt: t.dueAt,
        overdue,
        delayReason: t.delayReason,
        department: t.department,
        sourceType: t.sourceType,
      });
    }

    for (const d of floorDocs) {
      const dataObj = (d.data as Record<string, unknown> | null) ?? {};
      const hintIds = [dataObj.technicianId, dataObj.engineerId, dataObj.assignedToId, d.createdById].filter((x): x is string => typeof x === 'string');
      const hintNames = [dataObj.technician, dataObj.operator, dataObj.assignedTo, dataObj.workerName].filter((x): x is string => typeof x === 'string').map((s) => s.toLowerCase());
      const owner =
        hintIds.map((id) => byUserId.get(id) ?? byEmpKey.get(`emp:${id}`)).find(Boolean) ??
        people.find((p) => hintNames.some((n) => n && p.name.toLowerCase().includes(n)));
      if (owner) {
        owner.counts.erpJobs += 1;
        owner.erpJobs.push({
          id: d.id,
          docType: d.docType,
          docNo: d.docNo,
          subject: d.subject,
          partyName: d.partyName,
          status: d.status,
          href: docRoute(d.docType, d.id),
        });
      }
    }

    const summary = {
      totalPeople: people.length,
      officeEmployees: people.filter((p) => p.workGroup === 'EMPLOYEE').length,
      workers: people.filter((p) => p.workGroup === 'WORKER').length,
      presentToday: people.filter((p) => ['PRESENT', 'ON_DUTY', 'HALF_DAY'].includes(p.attendanceToday)).length,
      openEmployeeTasks: people.filter((p) => p.workGroup === 'EMPLOYEE').reduce((s, p) => s + p.counts.pending + p.counts.inProgress, 0),
      openWorkerWork: people.filter((p) => p.workGroup === 'WORKER').reduce((s, p) => s + p.counts.pending + p.counts.inProgress + p.counts.erpJobs, 0),
      overdueTasks: people.reduce((s, p) => s + p.counts.overdue, 0),
    };

    return { date: today, canSeeAll, summary, people };
  }

  async updateEnhancedTask(
    ctx: Ctx,
    id: string,
    b: { status?: string; delayReason?: string; subtasks?: unknown; comment?: string },
  ) {
    const t = await this.prisma.userTask.findUnique({ where: { id } });
    if (!t) throw notFound('Task');

    const comments = Array.isArray(t.comments) ? [...(t.comments as Record<string, unknown>[])] : [];
    if (b.comment?.trim()) {
      comments.push({ at: new Date().toISOString(), by: ctx.user.email, text: b.comment.trim() });
    }

    const updated = await this.prisma.userTask.update({
      where: { id },
      data: {
        ...(b.status ? { status: b.status as never, completedAt: b.status === 'COMPLETED' ? new Date() : null } : {}),
        ...(b.delayReason !== undefined ? { delayReason: b.delayReason } : {}),
        ...(b.subtasks !== undefined ? { subtasks: b.subtasks as never } : {}),
        comments: comments as never,
      },
      include: { assignee: { select: { id: true, firstName: true, lastName: true, email: true } } },
    });

    // Spawn next recurring instance on completion
    if (b.status === 'COMPLETED' && t.recurrence && t.recurrence !== 'NONE') {
      const days = t.recurrence === 'DAILY' ? 1 : t.recurrence === 'WEEKLY' ? 7 : 30;
      const baseDue = t.dueAt ?? new Date();
      await this.prisma.userTask.create({
        data: {
          title: t.title,
          description: t.description,
          department: t.department,
          priority: t.priority,
          recurrence: t.recurrence,
          dueAt: new Date(baseDue.getTime() + days * 86400_000),
          assigneeId: t.assigneeId,
          createdById: t.createdById,
          sourceType: 'RECURRING',
        },
      });
    }

    return updated;
  }

  async escalateOverdueTasks() {
    const cutoff = new Date(Date.now() - 24 * 3600_000);
    const overdue = await this.prisma.userTask.findMany({
      where: { status: { in: ['PENDING', 'IN_PROGRESS'] }, dueAt: { lt: cutoff }, escalatedAt: null },
      take: 25,
    });
    for (const t of overdue) {
      if (t.createdById) {
        await this.prisma.notification.create({
          data: {
            userId: t.createdById,
            channel: 'IN_APP',
            title: `Overdue task escalation: ${t.title}`,
            body: `Task was due on ${t.dueAt?.toLocaleDateString('en-IN')} and remains open.`,
            href: '/automation/tasks',
            module: 'tasks',
            category: 'URGENT',
            priority: 'HIGH',
          },
        });
      }
      await this.prisma.userTask.update({ where: { id: t.id }, data: { escalatedAt: new Date() } });
    }
    return { escalated: overdue.length };
  }

  // ── WORKFLOW AUTOMATION ENGINE ──────────────────────────────────────────

  listWorkflows() {
    return this.prisma.automationRule.findMany({
      orderBy: [{ priority: 'asc' }, { updatedAt: 'desc' }],
      include: { executions: { orderBy: { createdAt: 'desc' }, take: 5 } },
      take: 50,
    });
  }

  createWorkflow(ctx: Ctx, body: { name: string; description?: string; module: string; triggerType?: string; triggerConfig?: Record<string, unknown>; actionType?: string; actionConfig?: Record<string, unknown>; requiresApproval?: boolean; enabled?: boolean }) {
    if (!body.name?.trim()) throw new BusinessError('Workflow name is required.');
    return this.prisma.automationRule.create({
      data: {
        name: body.name.trim(),
        description: body.description?.trim() ?? null,
        module: body.module || 'automation',
        triggerType: (body.triggerType as never) || 'SCHEDULE',
        triggerConfig: (body.triggerConfig ?? { schedule: '09:00 IST' }) as never,
        actionType: (body.actionType as never) || 'CREATE_NOTIFICATION',
        actionConfig: (body.actionConfig ?? {}) as never,
        requiresApproval: body.requiresApproval ?? true,
        enabled: Boolean(body.enabled),
        createdById: ctx.user.id,
      },
    });
  }

  async toggleWorkflow(ctx: Ctx, id: string, enabled: boolean) {
    const row = await this.prisma.automationRule.findUnique({ where: { id } });
    if (!row) throw notFound('Workflow rule');
    await this.audit.log({ actorId: ctx.user.id, module: 'automation', action: enabled ? 'WORKFLOW_ENABLE' : 'WORKFLOW_DISABLE', entityType: 'AutomationRule', entityId: id });
    return this.prisma.automationRule.update({ where: { id }, data: { enabled, updatedById: ctx.user.id } });
  }

  /** Runs a workflow manually with idempotency check + optional external n8n/Make webhook forward. */
  async runWorkflow(ctx: Ctx, id: string, idempotencyKey?: string) {
    const rule = await this.prisma.automationRule.findUnique({ where: { id } });
    if (!rule) throw notFound('Workflow rule');
    if (idempotencyKey) {
      const dup = await this.prisma.automationExecution.findFirst({ where: { ruleId: id, entityId: idempotencyKey } });
      if (dup) return { skipped: true, reason: 'Duplicate idempotency key', execution: dup };
    }

    let status = 'SUCCESS';
    let message = `Executed workflow "${rule.name}".`;
    const wfCfg = await this.cfg.getRaw('workflows');
    const webhookUrl = wfCfg.n8nWebhookUrl || wfCfg.makeWebhookUrl || process.env.N8N_WEBHOOK_URL || '';

    if (webhookUrl) {
      try {
        const res = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ruleId: rule.id, name: rule.name, module: rule.module, companyId: ctx.companyId, actionConfig: rule.actionConfig }),
          signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) { status = 'FAILED'; message = `External webhook returned HTTP ${res.status}`; }
        else message = `Dispatched to automation webhook + logged in ERP.`;
      } catch (e) {
        status = 'FAILED';
        message = `Webhook failed: ${(e as Error).message}`;
      }
    }

    const execution = await this.prisma.automationExecution.create({
      data: {
        ruleId: id,
        status,
        entityType: 'IDEMPOTENCY',
        entityId: idempotencyKey || `${Date.now()}`,
        message,
        detail: { companyId: ctx.companyId, actorId: ctx.user.id } as never,
      },
    });
    return { skipped: false, execution };
  }

  /** Lists AI & Automation Activity & Audit logs (unified read view across AiUsageLog, AuditLog, ExternalSyncRun). */
  async activityLogs() {
    const [aiLogs, auditLogs, syncRuns] = await Promise.all([
      this.prisma.aiUsageLog.findMany({ orderBy: { createdAt: 'desc' }, take: 80 }),
      this.prisma.auditLog.findMany({ where: { module: { in: ['automation', 'tasks', 'ai'] } }, orderBy: { createdAt: 'desc' }, take: 80 }),
      this.prisma.externalSyncRun.findMany({ orderBy: { startedAt: 'desc' }, take: 50 }),
    ]);
    return { aiLogs, auditLogs, syncRuns };
  }
}
