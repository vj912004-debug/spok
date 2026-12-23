import { Injectable, Logger } from '@nestjs/common';
import { waNumber } from '@sumesh/domain';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../../audit/audit.service.js';
import { claudeClient, claudeSettings, replyText } from '../../ai/providers/claude.provider.js';
import { openAiChatCompletion, openAiSettings } from '../../ai/providers/openai.provider.js';
import { BusinessError, notFound } from '../../core/business-error.js';
import { type Ctx } from '../../core/company-context.js';
import { IntegrationConfigService } from '../../core/integration-config.service.js';
import { MessagingGateway } from '../engage/messaging.gateway.js';
import { AutomationConfigService } from './automation-config.service.js';
import { verifyMetaWebhookSignature, wrapUntrustedExternal } from './automation-crypto.util.js';

const REPLY_KEYWORDS: { re: RegExp; status: 'COMPLETED' | 'IN_PROGRESS' | 'PENDING'; delay?: string }[] = [
  { re: /^(done|completed|finished|complete)\b/i, status: 'COMPLETED' },
  { re: /^(in progress|working|started|ongoing)\b/i, status: 'IN_PROGRESS' },
  { re: /^(pending|hold)\b/i, status: 'PENDING' },
  { re: /^(delayed|delay)\b/i, status: 'IN_PROGRESS', delay: 'Delayed reported via WhatsApp' },
  { re: /^(material unavailable|no stock|shortage)\b/i, status: 'PENDING', delay: 'Material unavailable' },
  { re: /^(approval required|need approval)\b/i, status: 'PENDING', delay: 'Approval required' },
];

export type ParsedTaskIntent = {
  employeeName: string | null;
  title: string;
  dueDateIso: string | null;
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  machineOrDocRef: string | null;
  needsClarification: boolean;
  clarificationQuestion: string | null;
};

@Injectable()
export class WhatsappAutomationService {
  private readonly log = new Logger('WhatsAppAutomation');

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: MessagingGateway,
    private readonly cfg: IntegrationConfigService,
    private readonly autoCfg: AutomationConfigService,
    private readonly audit: AuditService,
  ) {}

  async verifyWebhookChallenge(mode?: string, token?: string, challenge?: string) {
    const raw = await this.autoCfg.getRaw('whatsapp');
    const verifyToken = raw.verifyToken || process.env.WHATSAPP_VERIFY_TOKEN || '';
    if (mode === 'subscribe' && verifyToken && token === verifyToken && challenge) {
      return challenge;
    }
    throw new BusinessError('Invalid webhook verification token.');
  }

  async verifyWebhookPostSignature(rawBody: string | Buffer, sigHeader: string | undefined) {
    const raw = await this.autoCfg.getRaw('whatsapp');
    const secret = raw.appSecret || process.env.WHATSAPP_APP_SECRET || '';
    if (!secret) return true; // Skip HMAC check only when appSecret is not yet configured
    return verifyMetaWebhookSignature(rawBody, sigHeader, secret);
  }

  /** Lists inbound/outbound WhatsApp Business messages logged by Meta Cloud API or QR sends. */
  inbox(waPhone?: string) {
    return this.prisma.whatsappMessageLog.findMany({
      where: waPhone ? { waPhone: { contains: waPhone } } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 150,
    });
  }

  consents() {
    return this.prisma.employeeWaConsent.findMany({ orderBy: { updatedAt: 'desc' }, take: 200 });
  }

  async upsertConsent(ctx: Ctx, body: { phone: string; employeeId?: string; userId?: string; consented: boolean }) {
    const n = waNumber(body.phone);
    if (!n) throw new BusinessError('Enter a valid 10-digit WhatsApp mobile number.');
    return this.prisma.employeeWaConsent.upsert({
      where: { phone: n },
      update: {
        employeeId: body.employeeId ?? undefined,
        userId: body.userId ?? undefined,
        consented: body.consented,
        consentedAt: body.consented ? new Date() : undefined,
        revokedAt: body.consented ? null : new Date(),
        updatedById: ctx.user.id,
      },
      create: {
        phone: n,
        employeeId: body.employeeId ?? null,
        userId: body.userId ?? null,
        consented: body.consented,
        consentedAt: body.consented ? new Date() : null,
        updatedById: ctx.user.id,
      },
    });
  }

  /** Fetches Meta-approved message templates when configured, plus ERP policy-safe defaults. */
  async templates() {
    const wa = await this.cfg.getWhatsappConfig();
    const autoRaw = await this.autoCfg.getRaw('whatsapp');
    const wabaId = autoRaw.wabaId || process.env.WHATSAPP_WABA_ID || '';
    if (wa.apiToken && wabaId) {
      try {
        const res = await fetch(`${wa.apiUrl}/${wabaId}/message_templates?limit=50`, {
          headers: { Authorization: `Bearer ${wa.apiToken}` },
          signal: AbortSignal.timeout(10000),
        });
        const j = (await res.json()) as { data?: { name: string; status: string; category: string; language: string }[] };
        if (res.ok && Array.isArray(j.data)) return { source: 'meta', items: j.data };
      } catch {
        // Fallback below
      }
    }
    return {
      source: 'erp_defaults',
      items: [
        { name: 'quotation_share', status: 'TEMPLATE_REQUIRED_ON_META', category: 'UTILITY', language: 'en' },
        { name: 'invoice_payment_reminder', status: 'TEMPLATE_REQUIRED_ON_META', category: 'UTILITY', language: 'en' },
        { name: 'employee_task_assigned', status: 'TEMPLATE_REQUIRED_ON_META', category: 'UTILITY', language: 'en' },
      ],
    };
  }

  /** Processes Meta Cloud API webhook payload (statuses + incoming messages + AI task assignment/updates). */
  async handleMetaWebhook(payload: Record<string, unknown>) {
    const entries = Array.isArray(payload.entry) ? payload.entry : [];
    let processed = 0;

    for (const entry of entries) {
      const changes = Array.isArray((entry as { changes?: unknown[] }).changes) ? (entry as { changes: unknown[] }).changes : [];
      for (const ch of changes) {
        const val = (ch as { value?: Record<string, unknown> }).value;
        if (!val) continue;

        // 1. Update delivery & read status
        const statuses = Array.isArray(val.statuses) ? val.statuses : [];
        for (const st of statuses) {
          const s = st as { id?: string; status?: string };
          if (s.id && s.status) {
            await this.prisma.whatsappMessageLog.updateMany({
              where: { wamid: s.id },
              data: { status: s.status.toUpperCase() },
            });
            processed++;
          }
        }

        // 2. Process incoming messages
        const contacts = Array.isArray(val.contacts) ? (val.contacts as { wa_id?: string; profile?: { name?: string } }[]) : [];
        const messages = Array.isArray(val.messages) ? val.messages : [];
        for (const msg of messages) {
          const m = msg as { id?: string; from?: string; type?: string; text?: { body?: string } };
          if (!m.from) continue;
          const body = m.text?.body?.trim() || `[${m.type || 'message'}]`;
          const contactName = contacts.find((c) => c.wa_id === m.from)?.profile?.name ?? null;
          await this.prisma.whatsappMessageLog.create({
            data: {
              direction: 'IN',
              provider: 'cloud_api',
              wamid: m.id ?? null,
              waPhone: m.from,
              contactName,
              messageType: m.type || 'text',
              body,
              status: 'RECEIVED',
              payload: m as never,
            },
          }).catch(() => undefined);
          await this.processIncomingText(m.from, body);
          processed++;
        }
      }
    }
    return { processed };
  }

  /** Parses natural-language manager task instructions using Claude/OpenAI with deterministic fallback. */
  async parseTaskInstruction(message: string): Promise<ParsedTaskIntent> {
    const prompt = `Extract a single office task from this manager instruction.\n${wrapUntrustedExternal('whatsapp_instruction', message, 1000)}\n\nReturn ONLY JSON: {"employeeName": string|null, "title": string, "dueDateIso": "YYYY-MM-DD"|null, "priority": "LOW"|"NORMAL"|"HIGH"|"URGENT", "machineOrDocRef": string|null, "needsClarification": boolean, "clarificationQuestion": string|null}. Today is ${new Date().toISOString().slice(0, 10)}.`;
    try {
      let raw = '';
      if (claudeSettings().enabled) {
        const res = await claudeClient().beta.messages.create({
          model: claudeSettings().model,
          max_tokens: 400,
          system: 'Extract task assignment fields safely into JSON only.',
          messages: [{ role: 'user', content: prompt }],
        });
        raw = replyText(res);
      } else if (openAiSettings().enabled) {
        const s = openAiSettings();
        const res = await openAiChatCompletion({
          apiKey: s.apiKey,
          baseUrl: s.baseUrl,
          model: s.model,
          messages: [{ role: 'system', content: 'Extract task assignment fields safely into JSON only.' }, { role: 'user', content: prompt }],
          maxTokens: 400,
        });
        raw = res.choices?.[0]?.message?.content ?? '';
      }
      const match = /\{[\s\S]*\}/.exec(raw);
      if (match) return JSON.parse(match[0]) as ParsedTaskIntent;
    } catch (e) {
      this.log.warn(`AI task parse fallback: ${(e as Error).message}`);
    }

    // Deterministic fallback parser: e.g. "Ask Ramesh to dispatch the 5 KL filter machine by Friday"
    const askMatch = /^(?:ask|tell|assign)\s+([a-zA-Z]+(?:\s+[a-zA-Z]+)?)\s+to\s+(.+)$/i.exec(message.trim());
    const employeeName = askMatch?.[1]?.trim() ?? null;
    const body = askMatch?.[2]?.trim() ?? message.trim();
    const docMatch = /\b((?:SP|SPF)\/[A-Z]{2,5}\/\d{2}-\d{2}\/\d{3,5})\b/i.exec(message);
    return {
      employeeName,
      title: body.replace(/\s+by\s+(today|tomorrow|friday|monday|tuesday|wednesday|thursday|saturday|sunday)\s*$/i, '').trim(),
      dueDateIso: null,
      priority: /\burgent|asap|immediate\b/i.test(message) ? 'URGENT' : 'NORMAL',
      machineOrDocRef: docMatch?.[1] ?? null,
      needsClarification: !employeeName,
      clarificationQuestion: !employeeName ? 'Which employee should this task be assigned to?' : null,
    };
  }

  /** Assigns a task from a WhatsApp command (can be triggered by inbound WhatsApp or tested/used by authorized manager UI). */
  async assignTaskFromMessage(ctx: Ctx, input: { message: string; senderPhone?: string }) {
    const parsed = await this.parseTaskInstruction(input.message);
    if (parsed.needsClarification || !parsed.employeeName) {
      return { ok: false, needsClarification: true, question: parsed.clarificationQuestion ?? 'Specify the employee name clearly.' };
    }

    const nameParts = parsed.employeeName.split(/\s+/);
    const empUser = await this.prisma.user.findFirst({
      where: {
        status: 'ACTIVE',
        OR: [
          { firstName: { contains: nameParts[0]!, mode: 'insensitive' } },
          { email: { contains: nameParts[0]!, mode: 'insensitive' } },
        ],
      },
      include: { employee: { select: { phone: true } } },
    });

    if (!empUser) {
      return { ok: false, needsClarification: true, question: `No active ERP user/employee matched "${parsed.employeeName}". Check employee name.` };
    }

    // Duplicate task guard (same assignee + similar title created in last 10 mins)
    const recentDup = await this.prisma.userTask.findFirst({
      where: {
        assigneeId: empUser.id,
        title: { equals: parsed.title, mode: 'insensitive' },
        createdAt: { gt: new Date(Date.now() - 10 * 60_000) },
      },
    });
    if (recentDup) {
      return { ok: false, duplicate: true, task: recentDup, question: 'A matching task was already created in the last 10 minutes.' };
    }

    const task = await this.prisma.userTask.create({
      data: {
        title: parsed.title,
        description: input.message,
        priority: parsed.priority,
        dueAt: parsed.dueDateIso ? new Date(`${parsed.dueDateIso}T18:00:00+05:30`) : null,
        sourceType: 'WHATSAPP',
        sourceRef: input.senderPhone ?? null,
        assigneeId: empUser.id,
        createdById: ctx.user.id,
      },
      include: { assignee: { select: { firstName: true, lastName: true, email: true } } },
    });

    await this.audit.log({ actorId: ctx.user.id, module: 'tasks', action: 'WA_AI_TASK_ASSIGN', entityType: 'UserTask', entityId: task.id, after: { title: task.title, assigneeId: empUser.id } });

    // Notify employee via WhatsApp if consent + phone exist
    const empPhone = waNumber(empUser.employee?.phone);
    let notified = false;
    if (empPhone) {
      const consent = await this.prisma.employeeWaConsent.findUnique({ where: { phone: empPhone } });
      if (consent?.consented && this.gateway.whatsappMode === 'whatsapp') {
        const res = await this.gateway.whatsapp({
          to: empPhone,
          text: `New task assigned: "${task.title}" (${task.priority}). Reply with Done, In progress, Pending, Delayed, or Material unavailable.`,
        });
        await this.prisma.whatsappMessageLog.create({
          data: { direction: 'OUT', provider: 'cloud_api', wamid: res.id, waPhone: empPhone, body: `Task assigned: ${task.title}`, status: res.ok ? 'SENT' : 'FAILED', error: res.error, linkedTaskId: task.id, actorUserId: ctx.user.id, consentVerified: true },
        });
        notified = res.ok;
      }
    }

    return { ok: true, task, parsed, notifiedViaWhatsapp: notified };
  }

  /** Processes incoming WhatsApp text from employees (status updates) or managers (task assignments). */
  async processIncomingText(senderPhoneRaw: string, text: string) {
    const phone = waNumber(senderPhoneRaw);
    if (!phone) return { ignored: true };

    const emp = await this.prisma.employee.findFirst({
      where: { isActive: true, phone: { contains: phone.slice(-10) } },
      include: { user: { select: { id: true, firstName: true, role: { select: { code: true } } } } },
    });
    if (!emp?.user) return { ignored: true, reason: 'Unrecognized phone number' };

    // Check employee task status update keywords first
    const matched = REPLY_KEYWORDS.find((k) => k.re.test(text.trim()));
    if (matched) {
      const openTask = await this.prisma.userTask.findFirst({
        where: { assigneeId: emp.user.id, status: { in: ['PENDING', 'IN_PROGRESS'] } },
        orderBy: { createdAt: 'desc' },
      });
      if (!openTask) return { ok: false, reason: 'No open task found for employee' };
      const updated = await this.prisma.userTask.update({
        where: { id: openTask.id },
        data: {
          status: matched.status,
          completedAt: matched.status === 'COMPLETED' ? new Date() : null,
          delayReason: matched.delay ?? openTask.delayReason,
        },
      });
      if (openTask.createdById) {
        await this.prisma.notification.create({
          data: {
            userId: openTask.createdById,
            channel: 'IN_APP',
            title: `Task update from ${emp.user.firstName}: ${updated.title}`,
            body: `Status changed to ${updated.status} via WhatsApp ("${text}").`,
            href: '/automation/tasks',
            module: 'tasks',
            category: matched.delay ? 'URGENT' : 'TASKS',
            priority: matched.delay ? 'HIGH' : 'NORMAL',
          },
        });
      }
      return { ok: true, action: 'task_updated', taskId: updated.id, status: updated.status };
    }

    // Check authorized manager WhatsApp task command
    const roleCode = emp.user.role.code;
    const isManager = ['SUPER_ADMIN', 'DIRECTOR', 'SALES_MANAGER', 'ACCOUNTS_MANAGER', 'PRODUCTION_MANAGER', 'SERVICE_MANAGER'].includes(roleCode);
    if (isManager && /^(ask|tell|assign)\s+/i.test(text.trim())) {
      const ctx = { user: { id: emp.user.id, email: emp.email, roleCode, permissions: [] }, companyId: 'default' } as unknown as Ctx;
      return this.assignTaskFromMessage(ctx, { message: text, senderPhone: phone });
    }

    return { ok: true, action: 'logged_only' };
  }
}
