import { Injectable, Logger } from '@nestjs/common';
import type Anthropic from '@anthropic-ai/sdk';
import { Prisma } from '@prisma/client';
import { DOC_FORMS, DOC_TYPES, checkProposal, proposalTotals, todayIst, type CleanProposal, type RawProposal } from '@sumesh/domain';
import { PrismaService } from '../../prisma/prisma.service.js';
import { DocEngineService } from '../../core/doc-engine.service.js';
import { SearchService } from '../../core/search.service.js';
import { BusinessError, notFound } from '../../core/business-error.js';
import { type Ctx } from '../../core/company-context.js';
import { MachineRecordService } from '../../masters/machine-record.service.js';
import { FinanceService } from '../finance/finance.service.js';
import { ServiceService } from '../service/service.service.js';
import { EngageService } from '../engage/engage.service.js';
import { claudeClient, claudeSettings, replyText } from '../../ai/providers/claude.provider.js';
import { openAiChatCompletion, openAiSettings, type OpenAiChatMessage, type OpenAiToolDefinition } from '../../ai/providers/openai.provider.js';
import { ASSISTANT_TOOLS, SYSTEM_PROMPT } from './assistant.tools.js';

type Msg = Anthropic.Beta.BetaMessageParam;
type MsgContent = Exclude<Msg['content'], undefined>;
type Block = Anthropic.Beta.BetaContentBlock;
/** What an AiMessage row stores in `toolCalls`: the exact blocks to replay, or a draft proposal. */
type Stored =
  | { kind: 'blocks'; replay: 'user' | 'assistant'; blocks: unknown[] }
  | { kind: 'openai_msg'; message: OpenAiChatMessage }
  | { kind: 'proposal'; status: 'PROPOSED' | 'CREATED' | 'DISMISSED'; companyId: string; proposal: CleanProposal; totals: ReturnType<typeof proposalTotals>; partyName: string | null; docId?: string; docNo?: string };
export type Step = { tool: string; ok: boolean; note: string };
export type ProposalView = { id: string; type: string; label: string; partyName: string | null; summary: string; lines: number; totals: ReturnType<typeof proposalTotals>; status: string; docId?: string; docNo?: string; route?: string };
type MessagesClient = { beta: { messages: { create: (body: Anthropic.Beta.MessageCreateParamsNonStreaming) => Promise<Anthropic.Beta.BetaMessage> } } };

const MAX_ROUNDS = 10;
const MAX_RESULT = 24_000;
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}… [truncated]` : s);

/**
 * Phase 9 — the ERP assistant on the Claude API (server-side; the key never leaves the API).
 * A manual tool loop so that every call can be permission-checked and logged. The assistant
 * reads through tools and can only propose drafts; a person confirms each one.
 */
@Injectable()
export class AssistantService {
  private readonly log = new Logger('Assistant');
  private client: MessagesClient | null = null;

  constructor(
    private readonly prisma: PrismaService, private readonly engine: DocEngineService, private readonly search: SearchService,
    private readonly machines: MachineRecordService, private readonly finance: FinanceService, private readonly service: ServiceService,
    private readonly engage: EngageService,
  ) {}

  /** Tests swap in a fake client. */
  useClient(c: MessagesClient) { this.client = c; }
  private api(): MessagesClient { return (this.client ??= claudeClient() as unknown as MessagesClient); }
  private useClaude() { return this.client !== null || claudeSettings().enabled; }
  private enabled() { return this.useClaude() || openAiSettings().enabled; }

  status(ctx: Ctx) {
    const model = this.useClaude()
      ? claudeSettings().model
      : openAiSettings().enabled
        ? openAiSettings().model
        : claudeSettings().model;
    return { enabled: this.enabled(), model, canUse: this.allowed(ctx) };
  }

  private allowed(ctx: Ctx) { return ctx.user.roleCode === 'SUPER_ADMIN' || ctx.user.permissions.includes('ai:view'); }
  private can(ctx: Ctx, perm: string) { return ctx.user.roleCode === 'SUPER_ADMIN' || ctx.user.permissions.includes(perm); }

  // ── conversations ───────────────────────────────────────────────────────
  conversations(ctx: Ctx) {
    return this.prisma.aiConversation.findMany({ where: { userId: ctx.user.id, module: 'assistant-v2' }, orderBy: { updatedAt: 'desc' }, take: 30, select: { id: true, title: true, updatedAt: true } });
  }

  async conversation(ctx: Ctx, id: string) {
    const conv = await this.prisma.aiConversation.findFirst({ where: { id, userId: ctx.user.id } });
    if (!conv) throw notFound('Conversation');
    const rows = await this.prisma.aiMessage.findMany({ where: { conversationId: id }, orderBy: { createdAt: 'asc' } });
    const out: { role: 'user' | 'assistant'; text: string; steps?: Step[]; proposals?: ProposalView[]; at: Date }[] = [];
    for (const r of rows) {
      const st = r.toolCalls as Stored | null;
      if (r.role === 'USER') out.push({ role: 'user', text: r.content, at: r.createdAt });
      else if (r.role === 'ASSISTANT' && r.content.trim()) out.push({ role: 'assistant', text: r.content, steps: (r.citations as Step[] | null) ?? undefined, at: r.createdAt });
      else if (r.role === 'SYSTEM' && st?.kind === 'proposal') {
        const last = out[out.length - 1];
        const view = this.view(r.id, st);
        if (last?.role === 'assistant') (last.proposals ??= []).push(view); else out.push({ role: 'assistant', text: '', proposals: [view], at: r.createdAt });
      }
    }
    return { id: conv.id, title: conv.title, messages: out };
  }

  private view(id: string, st: Extract<Stored, { kind: 'proposal' }>): ProposalView {
    const def = DOC_TYPES[st.proposal.type]!;
    return { id, type: st.proposal.type, label: def.label, partyName: st.partyName, summary: st.proposal.summary, lines: st.proposal.lines.length, totals: st.totals, status: st.status, docId: st.docId, docNo: st.docNo, route: st.docId ? `${def.route}/${st.docId}` : undefined };
  }

  // ── chat ────────────────────────────────────────────────────────────────
  async chat(ctx: Ctx, b: { conversationId?: string; message: string }) {
    if (!this.allowed(ctx)) throw new BusinessError('Your role does not include the AI assistant (ai:view).');
    if (!this.enabled()) {
      await this.usage(ctx, null, { success: false, error: 'AI is off', metadata: { request: b.message } });
      throw new BusinessError('The AI assistant is switched off. An administrator sets AI_ENABLED=true and ANTHROPIC_API_KEY or AI_API_KEY on the API server.');
    }
    const conv = b.conversationId
      ? await this.prisma.aiConversation.findFirst({ where: { id: b.conversationId, userId: ctx.user.id } })
      : await this.prisma.aiConversation.create({ data: { userId: ctx.user.id, module: 'assistant-v2', title: b.message.slice(0, 80) } });
    if (!conv) throw notFound('Conversation');
    const userText = `[${ctx.company.code} · GSTIN ${ctx.company.gstin} · today ${todayIst()} · ${ctx.user.roleCode}]\n${b.message}`;

    if (!this.useClaude()) {
      return this.chatOpenAi(ctx, conv.id, b.message, userText);
    }

    const messages = await this.history(conv.id);
    const userBlocks = [{ type: 'text' as const, text: userText }];
    messages.push({ role: 'user', content: userBlocks });
    await this.store(conv.id, 'USER', b.message, { kind: 'blocks', replay: 'user', blocks: userBlocks });

    const cfg = claudeSettings();
    const steps: Step[] = [];
    const proposals: ProposalView[] = [];
    let reply = '';
    for (let round = 0; round < MAX_ROUNDS; round++) {
      let res: Anthropic.Beta.BetaMessage;
      const started = Date.now();
      try {
        res = await this.api().beta.messages.create({
          model: cfg.model,
          max_tokens: 16000,
          system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
          tools: ASSISTANT_TOOLS,
          messages,
          output_config: { effort: cfg.effort },
          ...(cfg.fallbacks ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
        });
      } catch (e) {
        const msg = (e as Error).message;
        await this.usage(ctx, conv.id, { success: false, error: msg.slice(0, 500), metadata: { request: b.message, round } });
        this.log.warn(`Claude call failed: ${msg}`);
        throw new BusinessError(`The assistant could not reach Claude: ${msg.slice(0, 200)}`);
      }
      const toolUses = res.content.filter((x): x is Anthropic.Beta.BetaToolUseBlock => x.type === 'tool_use');
      const text = replyText(res);
      await this.usage(ctx, conv.id, {
        model: res.model, inputTokens: res.usage.input_tokens, outputTokens: res.usage.output_tokens,
        metadata: {
          request: round === 0 ? b.message : undefined, round, ms: Date.now() - started, stopReason: res.stop_reason,
          cacheRead: res.usage.cache_read_input_tokens ?? 0, toolCalls: toolUses.map((t) => ({ name: t.name, input: t.input })), response: cut(text, 4000),
          ...(res.stop_reason === 'refusal' ? { refusal: res.stop_details ?? null } : {}),
        } as Prisma.InputJsonValue,
      });
      // replay exactly what came back (thinking and fallback blocks included)
      messages.push({ role: 'assistant', content: res.content as unknown as MsgContent });
      await this.store(conv.id, 'ASSISTANT', text, { kind: 'blocks', replay: 'assistant', blocks: res.content as Block[] }, toolUses.length ? undefined : steps);
      if (res.stop_reason === 'pause_turn') continue;
      if (res.stop_reason !== 'tool_use' || !toolUses.length) { reply = text; break; }

      const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
      for (const t of toolUses) {
        const r = await this.runTool(ctx, conv.id, t.name, (t.input ?? {}) as Record<string, unknown>);
        steps.push({ tool: t.name, ok: r.ok, note: r.note });
        if (r.proposal) proposals.push(r.proposal);
        results.push({ type: 'tool_result', tool_use_id: t.id, content: cut(r.content, MAX_RESULT), ...(r.ok ? {} : { is_error: true }) });
      }
      messages.push({ role: 'user', content: results });
      await this.store(conv.id, 'TOOL', steps.map((s) => s.tool).join(', '), { kind: 'blocks', replay: 'user', blocks: results });
      if (round === MAX_ROUNDS - 1) reply = 'I stopped after several lookups without finishing. Ask me a narrower question.';
    }
    await this.prisma.aiConversation.update({ where: { id: conv.id }, data: { updatedAt: new Date() } });
    return { conversationId: conv.id, reply, steps, proposals };
  }

  private async chatOpenAi(ctx: Ctx, conversationId: string, rawMessage: string, userText: string) {
    const cfg = openAiSettings();
    const tools: OpenAiToolDefinition[] = ASSISTANT_TOOLS.map((t) => ({
      type: 'function',
      function: {
        name: t.name,
        description: t.description ?? '',
        parameters: (t.input_schema ?? { type: 'object', properties: {} }) as Record<string, unknown>,
      },
    }));
    const messages: OpenAiChatMessage[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...(await this.openAiHistory(conversationId)),
    ];
    const userMsg: OpenAiChatMessage = { role: 'user', content: userText };
    messages.push(userMsg);
    await this.store(conversationId, 'USER', rawMessage, { kind: 'openai_msg', message: userMsg });

    const steps: Step[] = [];
    const proposals: ProposalView[] = [];
    let reply = '';
    for (let round = 0; round < MAX_ROUNDS; round++) {
      const started = Date.now();
      let res;
      try {
        res = await openAiChatCompletion({
          apiKey: cfg.apiKey,
          baseUrl: cfg.baseUrl,
          model: cfg.model,
          messages,
          tools,
          maxTokens: 4096,
        });
      } catch (e) {
        const msg = (e as Error).message;
        await this.usage(ctx, conversationId, { provider: 'openai', model: cfg.model, success: false, error: msg.slice(0, 500), metadata: { request: rawMessage, round } });
        this.log.warn(`OpenAI-compatible AI call failed: ${msg}`);
        throw new BusinessError(`The assistant could not reach AI: ${msg.slice(0, 200)}`);
      }
      const msg = res.choices?.[0]?.message;
      const toolCalls = msg?.tool_calls ?? [];
      const text = (msg?.content ?? '').trim();
      await this.usage(ctx, conversationId, {
        provider: 'openai',
        model: res.model ?? cfg.model,
        inputTokens: res.usage?.prompt_tokens,
        outputTokens: res.usage?.completion_tokens,
        metadata: {
          request: round === 0 ? rawMessage : undefined,
          round,
          ms: Date.now() - started,
          stopReason: res.choices?.[0]?.finish_reason ?? null,
          toolCalls: toolCalls.map((t) => ({ name: t.function.name, arguments: t.function.arguments })),
          response: cut(text, 4000),
        } as Prisma.InputJsonValue,
      });

      const assistantMsg: OpenAiChatMessage = {
        role: 'assistant',
        content: msg?.content ?? (toolCalls.length ? null : ''),
        ...(toolCalls.length ? { tool_calls: toolCalls } : {}),
      };
      messages.push(assistantMsg);
      await this.store(conversationId, 'ASSISTANT', text, { kind: 'openai_msg', message: assistantMsg }, toolCalls.length ? undefined : steps);
      if (!toolCalls.length) {
        reply = text;
        break;
      }

      for (const tc of toolCalls) {
        let parsedArgs: Record<string, unknown> = {};
        try {
          parsedArgs = (JSON.parse(tc.function.arguments || '{}') ?? {}) as Record<string, unknown>;
        } catch {
          parsedArgs = {};
        }
        const r = await this.runTool(ctx, conversationId, tc.function.name, parsedArgs);
        steps.push({ tool: tc.function.name, ok: r.ok, note: r.note });
        if (r.proposal) proposals.push(r.proposal);
        const toolMsg: OpenAiChatMessage = { role: 'tool', tool_call_id: tc.id, content: cut(r.content, MAX_RESULT) };
        messages.push(toolMsg);
        await this.store(conversationId, 'TOOL', tc.function.name, { kind: 'openai_msg', message: toolMsg });
      }
      if (round === MAX_ROUNDS - 1) reply = 'I stopped after several lookups without finishing. Ask me a narrower question.';
    }
    await this.prisma.aiConversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });
    return { conversationId, reply, steps, proposals };
  }

  private async openAiHistory(conversationId: string): Promise<OpenAiChatMessage[]> {
    const rows = await this.prisma.aiMessage.findMany({ where: { conversationId }, orderBy: { createdAt: 'asc' }, select: { role: true, content: true, toolCalls: true } });
    const out: OpenAiChatMessage[] = [];
    for (const r of rows) {
      const st = r.toolCalls as Stored | null;
      if (st?.kind === 'openai_msg') {
        out.push(st.message);
      } else if (r.role === 'USER' && r.content.trim()) {
        out.push({ role: 'user', content: r.content });
      } else if (r.role === 'ASSISTANT' && r.content.trim()) {
        out.push({ role: 'assistant', content: r.content });
      }
    }
    const last = out[out.length - 1];
    if (last?.role === 'assistant' && last.tool_calls?.length) {
      for (const tc of last.tool_calls) {
        out.push({ role: 'tool', tool_call_id: tc.id, content: 'Not run: the previous turn was interrupted.' });
      }
    }
    const tail = out[out.length - 1];
    if (tail?.role === 'user' || tail?.role === 'tool') {
      out.push({ role: 'assistant', content: '(previous turn ended without a reply)' });
    }
    return out;
  }

  private async history(conversationId: string): Promise<Msg[]> {
    const rows = await this.prisma.aiMessage.findMany({ where: { conversationId }, orderBy: { createdAt: 'asc' }, select: { toolCalls: true } });
    const out: Msg[] = [];
    for (const r of rows) {
      const st = r.toolCalls as Stored | null;
      if (st?.kind === 'blocks') out.push({ role: st.replay, content: st.blocks as MsgContent });
    }
    // A turn cut short (error mid-loop) can leave tool calls without results: close them so the API accepts the history.
    const last = out[out.length - 1];
    if (last?.role === 'assistant' && Array.isArray(last.content)) {
      const open = (last.content as { type: string; id?: string }[]).filter((x) => x.type === 'tool_use');
      if (open.length) out.push({ role: 'user', content: open.map((x) => ({ type: 'tool_result' as const, tool_use_id: x.id!, content: 'Not run: the previous turn was interrupted.', is_error: true })) });
    }
    if (out[out.length - 1]?.role === 'user') out.push({ role: 'assistant', content: [{ type: 'text', text: '(previous turn ended without a reply)' }] });
    return out;
  }

  private store(conversationId: string, role: 'USER' | 'ASSISTANT' | 'TOOL' | 'SYSTEM', content: string, st: Stored, steps?: Step[]) {
    return this.prisma.aiMessage.create({ data: { conversationId, role, content, toolCalls: st as unknown as Prisma.InputJsonValue, citations: steps?.length ? (steps as unknown as Prisma.InputJsonValue) : undefined } });
  }

  /** Every AI request, its response and every confirmation is logged with user and time. */
  private usage(ctx: Ctx, conversationId: string | null, d: { provider?: 'anthropic' | 'openai'; success?: boolean; error?: string; model?: string; inputTokens?: number; outputTokens?: number; metadata?: Prisma.InputJsonValue; action?: string }) {
    const provider = d.provider ?? (this.useClaude() ? 'anthropic' : openAiSettings().enabled ? 'openai' : 'anthropic');
    const defaultModel = provider === 'openai' ? openAiSettings().model : claudeSettings().model;
    return this.prisma.aiUsageLog.create({
      data: {
        userId: ctx.user.id, conversationId, action: d.action ?? 'assistant.chat', provider, model: d.model ?? defaultModel,
        success: d.success ?? true, error: d.error, inputTokens: d.inputTokens, outputTokens: d.outputTokens,
        metadata: { companyId: ctx.companyId, ...((d.metadata as object) ?? {}) } as Prisma.InputJsonValue,
      },
    }).catch((e) => this.log.error(`AI usage log failed: ${(e as Error).message}`));
  }

  // ── tools ───────────────────────────────────────────────────────────────
  async runTool(ctx: Ctx, conversationId: string, name: string, input: Record<string, unknown>): Promise<{ ok: boolean; content: string; note: string; proposal?: ProposalView }> {
    const s = (k: string) => (typeof input[k] === 'string' ? (input[k] as string).trim() : undefined);
    const ok = (data: unknown, note: string) => ({ ok: true, content: JSON.stringify(data), note });
    try {
      switch (name) {
        case 'search_erp': {
          const q = s('query');
          if (!q) throw new BusinessError('query is required');
          const hits = await this.search.search(ctx, q);
          return ok(hits.slice(0, 15).map((h) => ({ kind: h.kind, label: h.label, sub: h.sub, id: h.href.split('/').pop(), href: h.href })), `searched "${q}" (${hits.length})`);
        }
        case 'list_documents': {
          const type = (s('type') ?? '').toUpperCase();
          if (!DOC_TYPES[type]) throw new BusinessError(`Unknown document type ${type}.`);
          const r = await this.engine.list(ctx, type, { status: s('status'), search: s('search'), customerId: s('customerId'), vendorId: s('vendorId'), from: s('from'), to: s('to'), pageSize: Math.min(Number(input.limit) || 10, 25), sort: 'docDate:desc' });
          return ok({ total: r.meta.total, items: r.items.map((d) => ({ id: d.id, no: d.docNo, date: d.docDate.toISOString().slice(0, 10), status: d.status, stage: d.stage, party: d.partyName, subject: d.subject, total: d.grandTotal.toString(), balanceDue: d.balanceDue.toString(), aiDraft: d.isAiDrafted })) }, `listed ${DOC_TYPES[type]!.label} (${r.meta.total})`);
        }
        case 'get_document': {
          const type = (s('type') ?? '').toUpperCase();
          if (!DOC_TYPES[type]) throw new BusinessError(`Unknown document type ${type}.`);
          let id = s('id') ?? '';
          if (id.includes('/')) {
            const hit = await this.prisma.doc.findFirst({ where: { companyId: ctx.companyId, docType: type, docNo: id.replace(/-R\d+$/, '') }, orderBy: { revision: 'desc' }, select: { id: true } });
            if (!hit) throw notFound(`${DOC_TYPES[type]!.label} ${id}`);
            id = hit.id;
          }
          const d = await this.engine.get(ctx, type, id);
          return ok({
            id: d.id, no: d.docNoFull, date: d.docDate.toISOString().slice(0, 10), status: d.status, stage: d.stage, party: d.partyName, partyGstin: d.partyGstin, fields: d.fields,
            lines: d.lines.map((l) => ({ item: l.item?.name ?? null, description: l.description, qty: l.qty.toString(), uom: l.uom, rate: l.rate.toString(), gst: l.taxRatePct.toString(), amount: l.total.toString(), machine: l.machine?.serialNumber ?? null })),
            taxable: d.taxableTotal.toString(), tax: d.cgstTotal.add(d.sgstTotal).add(d.igstTotal).toString(), total: d.grandTotal.toString(), adjusted: d.adjustedTotal.toString(), balanceDue: d.balanceDue.toString(),
            irn: d.irn, cancelReason: d.cancelReason, chain: d.chain.nodes.map((n) => `${n.label} ${n.no ?? ''} (${n.status ?? ''})`), whatTheUserCanDo: d.actions,
          }, `read ${d.docNoFull}`);
        }
        case 'machine_status': {
          const m = await this.machines.bySerial(ctx, s('serial') ?? '');
          const rec = await this.machines.record(ctx, m.id) as Record<string, unknown> & { events?: { type: string; occurredAt: Date; title?: string; summary?: string | null }[] };
          const cover = await this.service.coverageFor(ctx, m.id).catch(() => null);
          const pick = (k: string) => (rec as Record<string, unknown>)[k];
          return ok({
            serial: m.serialNumber, name: m.name, status: pick('status'), ownership: pick('ownershipType'),
            customer: (pick('currentCustomer') as { companyName?: string } | null)?.companyName ?? null, store: (pick('warehouse') as { name?: string } | null)?.name ?? null,
            warrantyEnd: pick('warrantyEnd'), lastMaintenance: pick('lastMaintenanceDate'), coverToday: cover,
            recentEvents: (rec.events ?? []).slice(0, 12).map((e) => ({ type: e.type, at: e.occurredAt, title: e.title ?? e.summary ?? null })),
          }, `machine ${m.serialNumber}`);
        }
        case 'stock_on_hand': {
          if (!this.can(ctx, 'stores:view')) throw new BusinessError('You do not have permission to see stock (stores:view).');
          const itemId = s('itemId') ?? '';
          const item = await this.prisma.product.findUnique({ where: { id: itemId }, select: { name: true, productCode: true, reorderLevel: true } });
          if (!item) throw notFound('Item');
          const rows = await this.prisma.stockBalance.findMany({ where: { companyId: ctx.companyId, itemId }, include: { warehouse: { select: { name: true } } } });
          return ok({ item: item.name, code: item.productCode, reorderLevel: item.reorderLevel?.toString() ?? null, stores: rows.map((r) => ({ store: r.warehouse.name, qty: r.qty.toString(), reserved: r.reservedQty.toString(), free: r.qty.sub(r.reservedQty).toString() })) }, `stock of ${item.name}`);
        }
        case 'party_statement': {
          if (!this.can(ctx, 'finance:view')) throw new BusinessError('You do not have permission to see statements of account (finance:view).');
          const type = s('partyType') === 'VENDOR' ? 'VENDOR' : 'CUSTOMER';
          const st = await this.finance.partyLedger(ctx, type, s('id') ?? '', s('from'), s('to'));
          return ok(st, `statement of ${(st as { party?: { companyName?: string } }).party?.companyName ?? 'party'}`);
        }
        case 'todays_alerts':
          return ok(await this.engage.alerts(ctx), 'today\'s alerts');
        case 'get_form': {
          const type = (s('type') ?? '').toUpperCase();
          const f = DOC_FORMS[type];
          if (!f) throw new BusinessError(`Unknown document type ${type}.`);
          return ok({ type, label: DOC_TYPES[type]!.label, party: f.party, lines: f.lines, gst: f.tax, fields: f.fields.map((x) => ({ key: x.key, label: x.label, kind: x.kind, required: !!x.required, options: x.options?.map((o) => o.value) })), lineFields: f.lineFields?.map((x) => x.key) ?? [] }, `form of ${DOC_TYPES[type]!.label}`);
        }
        case 'propose_draft':
          return await this.propose(ctx, conversationId, input as RawProposal);
        default:
          return { ok: false, content: `Unknown tool ${name}.`, note: `unknown tool ${name}` };
      }
    } catch (e) {
      const msg = (e as Error).message || 'failed';
      return { ok: false, content: msg, note: `${name}: ${msg.slice(0, 120)}` };
    }
  }

  private async propose(ctx: Ctx, conversationId: string, raw: RawProposal) {
    const r = checkProposal(raw, { can: (m, a) => this.can(ctx, `${m}:${a}`) });
    if (!r.ok) return { ok: false, content: `Not proposed. Fix these and try again:\n- ${r.errors.join('\n- ')}`, note: `draft refused: ${r.errors[0]}` };
    const p = r.proposal;
    // ids must be real: the model may not invent them
    const party = p.customerId
      ? await this.prisma.customer.findUnique({ where: { id: p.customerId }, select: { companyName: true } })
      : p.vendorId ? await this.prisma.vendor.findUnique({ where: { id: p.vendorId }, select: { companyName: true } }) : null;
    if ((p.customerId || p.vendorId) && !party) return { ok: false, content: 'Not proposed: that customer / vendor id does not exist. Use search_erp to find it.', note: 'draft refused: unknown party' };
    const itemIds = p.lines.map((l) => l.itemId).filter((x): x is string => !!x);
    if (itemIds.length && (await this.prisma.product.count({ where: { id: { in: itemIds } } })) !== new Set(itemIds).size) return { ok: false, content: 'Not proposed: an item id does not exist. Use search_erp, or give a description without itemId.', note: 'draft refused: unknown item' };
    const machineIds = [...p.lines.map((l) => l.machineId), p.fields.machineId as string | undefined].filter((x): x is string => !!x);
    if (machineIds.length && (await this.prisma.machine.count({ where: { id: { in: machineIds } } })) !== new Set(machineIds).size) return { ok: false, content: 'Not proposed: a machine id does not exist. Use machine_status or search_erp.', note: 'draft refused: unknown machine' };
    const totals = proposalTotals(p);
    const st: Stored = { kind: 'proposal', status: 'PROPOSED', companyId: ctx.companyId, proposal: p, totals, partyName: party?.companyName ?? null };
    const row = await this.store(conversationId, 'SYSTEM', p.summary, st);
    const view = this.view(row.id, st);
    return {
      ok: true, proposal: view, note: `proposed ${view.label}${view.partyName ? ` for ${view.partyName}` : ''}`,
      content: JSON.stringify({ proposalId: row.id, shownToUser: true, saved: false, totals, next: 'The user now sees a card with a "Create draft" button. Nothing is saved until they click it. Tell them what to check.' }),
    };
  }

  // ── confirmation (a person's click) ─────────────────────────────────────
  private async proposalRow(ctx: Ctx, id: string) {
    const row = await this.prisma.aiMessage.findFirst({ where: { id, role: 'SYSTEM', conversation: { userId: ctx.user.id } } });
    const st = row?.toolCalls as Stored | null;
    if (!row || st?.kind !== 'proposal') throw notFound('Draft proposal');
    return { row, st };
  }

  async confirm(ctx: Ctx, id: string) {
    const { row, st } = await this.proposalRow(ctx, id);
    if (st.status !== 'PROPOSED') throw new BusinessError(st.status === 'CREATED' ? `Already created as ${st.docNo}.` : 'This proposal was dismissed.');
    if (st.companyId !== ctx.companyId) throw new BusinessError('Switch to the company this draft was proposed for, then create it.');
    const p = st.proposal;
    const doc = await this.engine.create(ctx, p.type, { docDate: p.docDate, customerId: p.customerId, vendorId: p.vendorId, fields: p.fields, lines: p.lines }, { isAiDrafted: true });
    const next: Stored = { ...st, status: 'CREATED', docId: doc.id, docNo: doc.docNo };
    await this.prisma.aiMessage.update({ where: { id: row.id }, data: { toolCalls: next as unknown as Prisma.InputJsonValue } });
    await this.usage(ctx, row.conversationId, { action: 'assistant.draft_created', metadata: { proposalId: id, docType: p.type, docId: doc.id, docNo: doc.docNo } });
    return this.view(id, next);
  }

  async dismiss(ctx: Ctx, id: string) {
    const { row, st } = await this.proposalRow(ctx, id);
    if (st.status !== 'PROPOSED') throw new BusinessError('Only an open proposal can be dismissed.');
    const next: Stored = { ...st, status: 'DISMISSED' };
    await this.prisma.aiMessage.update({ where: { id: row.id }, data: { toolCalls: next as unknown as Prisma.InputJsonValue } });
    await this.usage(ctx, row.conversationId, { action: 'assistant.draft_dismissed', metadata: { proposalId: id } });
    return this.view(id, next);
  }

  /** Admin view of the log (who asked what, when, tokens). */
  async logs(ctx: Ctx, take = 100) {
    if (!this.can(ctx, 'audit:view') && !this.can(ctx, 'settings:view')) throw new BusinessError('You do not have permission to see the AI log.');
    const rows = await this.prisma.aiUsageLog.findMany({ where: { action: { startsWith: 'assistant.' } }, orderBy: { createdAt: 'desc' }, take: Math.min(take, 500) });
    const users = await this.prisma.user.findMany({ where: { id: { in: [...new Set(rows.map((r) => r.userId).filter((x): x is string => !!x))] } }, select: { id: true, email: true } });
    const email = new Map(users.map((u) => [u.id, u.email]));
    return rows.map((r) => ({ ...r, user: r.userId ? email.get(r.userId) ?? r.userId : null }));
  }
}
