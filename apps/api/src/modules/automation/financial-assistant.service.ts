import { Injectable } from '@nestjs/common';
import { todayIst } from '@sumesh/domain';
import { PrismaService } from '../../prisma/prisma.service.js';
import { type Ctx } from '../../core/company-context.js';
import { FinanceService } from '../finance/finance.service.js';
import { EngageService } from '../engage/engage.service.js';
import { AutomationConfigService } from './automation-config.service.js';
import { claudeClient, claudeSettings, replyText } from '../../ai/providers/claude.provider.js';
import { openAiChatCompletion, openAiSettings } from '../../ai/providers/openai.provider.js';

@Injectable()
export class FinancialAssistantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly finance: FinanceService,
    private readonly engage: EngageService,
    private readonly cfg: AutomationConfigService,
  ) {}

  /** Live AI Command Center pulling exclusively from existing ERP tables + extension logs (no duplicate business data). */
  async commandCenter(ctx: Ctx) {
    const canFinance = ctx.user.roleCode === 'SUPER_ADMIN' || ctx.user.permissions.includes('finance:view');
    const canSales = ctx.user.roleCode === 'SUPER_ADMIN' || ctx.user.permissions.includes('sales:view');
    const canPurchase = ctx.user.roleCode === 'SUPER_ADMIN' || ctx.user.permissions.includes('purchase:view');
    const canDispatch = ctx.user.roleCode === 'SUPER_ADMIN' || ctx.user.permissions.includes('dispatch:view');

    const now = new Date();
    const todayStart = new Date(`${todayIst()}T00:00:00+05:30`);
    const todayEnd = new Date(`${todayIst()}T23:59:59+05:30`);
    const cutoff24h = new Date(Date.now() - 24 * 3600_000);
    const monthAgo = new Date(Date.now() - 30 * 86400_000);

    const [
      pendingEmails,
      urgentEmails,
      pendingReplies24h,
      todaysMeetings,
      todaysTasks,
      overdueTasks,
      pendingPOs,
      pendingSOs,
      pendingDispatches,
      outstandingCustomers,
      upcomingFollowUps,
      whatsappMessages24h,
      erpApprovals,
      aiApprovals,
      aiUsage30d,
      integrations,
      recentAutomations,
      alerts,
    ] = await Promise.all([
      this.prisma.officeEmailMessage.count({ where: { isUnread: true } }),
      this.prisma.officeEmailMessage.count({ where: { priority: 'URGENT', needsReply: true, repliedAt: null } }),
      this.prisma.officeEmailMessage.count({ where: { needsReply: true, repliedAt: null, receivedAt: { lt: cutoff24h } } }),
      this.prisma.officeCalendarEvent.findMany({ where: { status: 'SCHEDULED', startAt: { gte: todayStart, lte: todayEnd } }, orderBy: { startAt: 'asc' }, take: 10 }),
      this.prisma.userTask.findMany({
        where: { status: { in: ['PENDING', 'IN_PROGRESS'] }, ...(ctx.user.roleCode === 'SUPER_ADMIN' ? {} : { assigneeId: ctx.user.id }) },
        include: { assignee: { select: { firstName: true, lastName: true } } },
        orderBy: { dueAt: 'asc' },
        take: 15,
      }),
      this.prisma.userTask.count({ where: { status: { in: ['PENDING', 'IN_PROGRESS'] }, dueAt: { lt: now } } }),
      canPurchase ? this.prisma.doc.count({ where: { companyId: ctx.companyId, docType: 'PO', status: 'APPROVED', convertState: { not: 'FULL' } } }) : 0,
      canSales ? this.prisma.doc.count({ where: { companyId: ctx.companyId, docType: 'SO', status: 'APPROVED', convertState: { not: 'FULL' } } }) : 0,
      canDispatch ? this.prisma.doc.count({ where: { companyId: ctx.companyId, docType: { in: ['PL', 'DC'] }, status: { in: ['DRAFT', 'SUBMITTED'] } } }) : 0,
      canFinance
        ? this.prisma.doc.findMany({
            where: { companyId: ctx.companyId, docType: { in: ['TI', 'DN'] }, status: { in: ['APPROVED', 'CLOSED'] }, balanceDue: { gt: 0 } },
            select: { id: true, docNo: true, partyName: true, dueDate: true, balanceDue: true },
            orderBy: { balanceDue: 'desc' },
            take: 10,
          })
        : [],
      canSales ? this.prisma.doc.count({ where: { companyId: ctx.companyId, docType: { in: ['LEAD', 'ENQ', 'QTN'] }, status: { in: ['APPROVED', 'SUBMITTED'] } } }) : 0,
      this.prisma.whatsappMessageLog.count({ where: { createdAt: { gte: cutoff24h } } }),
      this.prisma.doc.count({ where: { companyId: ctx.companyId, status: 'SUBMITTED' } }),
      this.prisma.aiApprovalItem.count({ where: { status: 'PENDING' } }),
      this.prisma.aiUsageLog.aggregate({
        where: { createdAt: { gte: monthAgo } },
        _count: { _all: true },
        _sum: { inputTokens: true, outputTokens: true },
      }),
      this.cfg.getAllStatuses(),
      this.prisma.automationExecution.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { rule: { select: { name: true, module: true } } },
      }),
      this.engage.alerts(ctx),
    ]);

    const inTok = aiUsage30d._sum.inputTokens ?? 0;
    const outTok = aiUsage30d._sum.outputTokens ?? 0;
    // Conservative token cost estimate (approx USD per 1M tokens)
    const estimatedCostUsd = Number(((inTok * 3 + outTok * 15) / 1_000_000).toFixed(4));

    return {
      company: { code: ctx.company.code, name: ctx.company.legalName },
      widgets: {
        pendingEmails,
        urgentEmails,
        pendingReplies24h,
        todaysMeetingsCount: todaysMeetings.length,
        todaysTasksCount: todaysTasks.length,
        overdueTasks,
        pendingPOs,
        pendingSOs,
        pendingDispatches,
        outstandingReceivableCount: outstandingCustomers.length,
        upcomingFollowUps,
        whatsappNotifications24h: whatsappMessages24h,
        pendingApprovals: erpApprovals + aiApprovals,
        erpApprovals,
        aiApprovals,
      },
      todaysMeetings,
      todaysTasks,
      outstandingCustomers: outstandingCustomers.map((x) => ({
        id: x.id,
        docNo: x.docNo,
        partyName: x.partyName,
        dueDate: x.dueDate ? x.dueDate.toISOString().slice(0, 10) : null,
        balanceDue: x.balanceDue.toString(),
        href: `/billing/invoices/${x.id}`,
      })),
      alerts,
      aiUsage: {
        requests30d: aiUsage30d._count._all,
        inputTokens: inTok,
        outputTokens: outTok,
        estimatedCostUsd,
      },
      integrations: integrations.integrations.map((i) => ({
        key: i.key,
        name: i.name,
        connected: i.connected,
        enabled: i.enabled,
        detail: i.detail,
      })),
      recentAutomations,
      dailySummary: [
        `${erpApprovals + aiApprovals} approval item(s) waiting`,
        `${todaysTasks.length} active task(s) (${overdueTasks} overdue)`,
        canPurchase ? `${pendingPOs} open purchase order(s)` : null,
        canSales ? `${pendingSOs} open sales order(s)` : null,
        `${urgentEmails} urgent email(s), ${pendingReplies24h} reply pending >24h`,
      ].filter(Boolean).join(' · '),
    };
  }

  /** Deterministic Financial Intelligence + Tally read-only synthesis (AI only explains; never mutates ledger). */
  async financialAnalysis(ctx: Ctx) {
    const [customerAgeing, vendorAgeing, trialBalance, tallyRecs, expenses] = await Promise.all([
      this.finance.ageing(ctx, 'CUSTOMER'),
      this.finance.ageing(ctx, 'VENDOR'),
      this.finance.trialBalance(ctx),
      this.prisma.externalSyncRecord.findMany({ where: { system: 'TALLY_ERP9' }, orderBy: { syncedAt: 'desc' }, take: 50 }),
      this.prisma.doc.findMany({
        where: { companyId: ctx.companyId, docType: 'EXP', status: 'APPROVED' },
        select: { docNo: true, docDate: true, subject: true, grandTotal: true },
        orderBy: { docDate: 'desc' },
        take: 15,
      }),
    ]);

    return {
      generatedAt: new Date().toISOString(),
      customerAgeing,
      vendorAgeing,
      trialBalance,
      recentExpenses: expenses.map((e) => ({ docNo: e.docNo, date: e.docDate.toISOString().slice(0, 10), subject: e.subject, total: e.grandTotal.toString() })),
      tallySnapshotCount: tallyRecs.length,
    };
  }

  /** Generates weekly Monday outstanding-payment summary & queues editable reminders for approval if requested. */
  async weeklyOutstandingSummary(ctx: Ctx, queueReminders = false) {
    const overdueDocs = await this.prisma.doc.findMany({
      where: {
        companyId: ctx.companyId,
        docType: { in: ['TI', 'DN'] },
        status: { in: ['APPROVED', 'CLOSED'] },
        balanceDue: { gt: 0 },
      },
      include: { customer: { select: { id: true, companyName: true, email: true, phone: true } } },
      orderBy: { dueDate: 'asc' },
      take: 100,
    });

    const byCustomer = new Map<string, { customerId: string | null; name: string; email: string | null; phone: string | null; count: number; totalDue: number; oldestDue: string | null; invoices: string[] }>();
    for (const d of overdueDocs) {
      const k = d.customerId || d.partyName || d.id;
      const cur = byCustomer.get(k) ?? {
        customerId: d.customerId,
        name: d.customer?.companyName || d.partyName || 'Customer',
        email: d.customer?.email ?? null,
        phone: d.customer?.phone ?? null,
        count: 0,
        totalDue: 0,
        oldestDue: d.dueDate ? d.dueDate.toISOString().slice(0, 10) : null,
        invoices: [],
      };
      cur.count += 1;
      cur.totalDue += Number(d.balanceDue.toString());
      cur.invoices.push(d.docNo);
      byCustomer.set(k, cur);
    }

    const customers = [...byCustomer.values()].sort((a, b) => b.totalDue - a.totalDue);
    const totalOutstanding = customers.reduce((s, c) => s + c.totalDue, 0);

    let queued = 0;
    if (queueReminders) {
      for (const c of customers.slice(0, 10)) {
        if (!c.email && !c.phone) continue;
        const msg = `Dear ${c.name}, kindly review your outstanding balance of INR ${c.totalDue.toLocaleString('en-IN')} across ${c.count} invoice(s) (${c.invoices.slice(0, 4).join(', ')}). Regards, Sumesh Petroleum.`;
        await this.prisma.aiApprovalItem.create({
          data: {
            actionType: c.email ? 'EMAIL_SEND' : 'WHATSAPP_SENSITIVE',
            title: `Payment reminder: ${c.name}`,
            summary: `Outstanding INR ${c.totalDue.toLocaleString('en-IN')} (${c.count} invoices)`,
            payload: { to: c.email || c.phone, subject: `Payment reminder — Sumesh Petroleum`, body: msg, companyId: ctx.companyId } as never,
            status: 'PENDING',
            companyId: ctx.companyId,
            requestedById: ctx.user.id,
          },
        });
        queued++;
      }
    }

    return { generatedAt: new Date().toISOString(), totalOutstanding, customerCount: customers.length, customers, remindersQueuedForApproval: queued };
  }

  /** Explains financial metrics using AI safely (no invented numbers). */
  async explainFinancials(ctx: Ctx, question: string) {
    const data = await this.financialAnalysis(ctx);
    const prompt = `Using ONLY the deterministic ERP financial figures below, answer the user's question in clear business language (Indian Rupees formatting). Never invent numbers.\n\nQuestion: ${question}\n\nData: ${JSON.stringify(data).slice(0, 8000)}`;
    let explanation = `Financial overview prepared for ${ctx.company.legalName}. Recent expenses: ${data.recentExpenses.length}; synced Tally snapshot records: ${data.tallySnapshotCount}.`;
    try {
      if (claudeSettings().enabled) {
        const res = await claudeClient().beta.messages.create({
          model: claudeSettings().model,
          max_tokens: 900,
          system: 'Explain verified ERP financial data accurately. Never alter accounting entries.',
          messages: [{ role: 'user', content: prompt }],
        });
        explanation = replyText(res) || explanation;
      } else if (openAiSettings().enabled) {
        const s = openAiSettings();
        const res = await openAiChatCompletion({
          apiKey: s.apiKey,
          baseUrl: s.baseUrl,
          model: s.model,
          messages: [{ role: 'system', content: 'Explain verified ERP financial data accurately.' }, { role: 'user', content: prompt }],
          maxTokens: 900,
        });
        explanation = res.choices?.[0]?.message?.content?.trim() || explanation;
      }
    } catch {
      // Fallback already populated
    }
    return { explanation, data };
  }

  /** AI Reports & Analytics: deterministic monthly sales, purchases, outstanding, and task productivity reports. */
  async reportsSummary(ctx: Ctx) {
    const monthStart = new Date(`${todayIst().slice(0, 7)}-01T00:00:00+05:30`);
    const [salesMonth, purchaseMonth, tasksByEmp] = await Promise.all([
      this.prisma.doc.aggregate({
        where: { companyId: ctx.companyId, docType: 'TI', status: { in: ['APPROVED', 'CLOSED'] }, docDate: { gte: monthStart } },
        _count: { _all: true },
        _sum: { taxableTotal: true, grandTotal: true },
      }),
      this.prisma.doc.aggregate({
        where: { companyId: ctx.companyId, docType: 'PB', status: { in: ['APPROVED', 'CLOSED'] }, docDate: { gte: monthStart } },
        _count: { _all: true },
        _sum: { taxableTotal: true, grandTotal: true },
      }),
      this.prisma.userTask.groupBy({
        by: ['assigneeId', 'status'],
        _count: { _all: true },
      }),
    ]);

    const userIds = [...new Set(tasksByEmp.map((t) => t.assigneeId))];
    const users = await this.prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, firstName: true, lastName: true } });
    const nameMap = new Map(users.map((u) => [u.id, `${u.firstName} ${u.lastName}`.trim()]));

    const workload: Record<string, { employee: string; pending: number; inProgress: number; completed: number }> = {};
    for (const row of tasksByEmp) {
      const cur = (workload[row.assigneeId] ??= { employee: nameMap.get(row.assigneeId) ?? 'Employee', pending: 0, inProgress: 0, completed: 0 });
      if (row.status === 'PENDING') cur.pending += row._count._all;
      else if (row.status === 'IN_PROGRESS') cur.inProgress += row._count._all;
      else if (row.status === 'COMPLETED') cur.completed += row._count._all;
    }

    return {
      month: todayIst().slice(0, 7),
      monthlySales: { count: salesMonth._count._all, taxable: salesMonth._sum.taxableTotal?.toString() ?? '0', total: salesMonth._sum.grandTotal?.toString() ?? '0' },
      monthlyPurchases: { count: purchaseMonth._count._all, taxable: purchaseMonth._sum.taxableTotal?.toString() ?? '0', total: purchaseMonth._sum.grandTotal?.toString() ?? '0' },
      employeeWorkload: Object.values(workload),
    };
  }
}
