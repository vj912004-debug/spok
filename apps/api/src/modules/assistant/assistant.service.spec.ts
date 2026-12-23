import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { AssistantService } from './assistant.service.js';
import { OpenAiLlmProvider, openAiSettings } from '../../ai/providers/openai.provider.js';

type Row = Record<string, any>;
let seq = 0;
const id = () => `id${++seq}`;

/** Just enough of Prisma for the assistant: conversations, messages, the AI log and a few masters. */
function fakePrisma() {
  const conv: Row[] = [], msgs: Row[] = [], logs: Row[] = [];
  const match = (r: Row, w: Row = {}): boolean => Object.entries(w).every(([k, v]) => {
    if (k === 'conversation') return conv.some((c) => c.id === r.conversationId && c.userId === (v as Row).userId);
    return r[k] === v;
  });
  return {
    conv, msgs, logs,
    aiConversation: {
      create: async ({ data }: Row) => { const r = { id: id(), ...data, updatedAt: new Date() }; conv.push(r); return r; },
      findFirst: async ({ where }: Row) => conv.find((c) => match(c, where)) ?? null,
      findMany: async () => conv,
      update: async ({ where, data }: Row) => Object.assign(conv.find((c) => c.id === where.id)!, data),
    },
    aiMessage: {
      create: async ({ data }: Row) => { const r = { id: id(), createdAt: new Date(Date.now() + seq), ...data }; msgs.push(r); return r; },
      findMany: async ({ where }: Row) => msgs.filter((m) => m.conversationId === where.conversationId),
      findFirst: async ({ where }: Row) => msgs.find((m) => match(m, where)) ?? null,
      update: async ({ where, data }: Row) => Object.assign(msgs.find((m) => m.id === where.id)!, data),
    },
    aiUsageLog: { create: async ({ data }: Row) => { logs.push(data); return data; } },
    customer: { findUnique: async ({ where }: Row) => (where.id === 'cust1' ? { companyName: 'Gujarat Power Transmission Ltd.' } : null) },
    vendor: { findUnique: async () => null },
    product: { count: async () => 0 },
    machine: { count: async () => 0 },
  };
}

const ctx = (perms: string[] = ['ai:view', 'sales:view', 'sales:create']) => ({
  user: { id: 'u1', email: 'a@b.c', roleId: 'r', roleCode: 'SALES_EXECUTIVE', permissions: perms },
  company: { id: 'co1', code: 'SP', gstin: '24ABACS2821F1ZT' }, companyId: 'co1', fy: null,
}) as any;

const msg = (content: any[], stop_reason: string) => ({ id: id(), model: 'claude-opus-5-5', role: 'assistant', type: 'message', content, stop_reason, stop_details: null, usage: { input_tokens: 100, output_tokens: 20, cache_read_input_tokens: 0 } });

describe('AssistantService (Claude tool loop)', () => {
  let prisma: ReturnType<typeof fakePrisma>;
  let engine: any;
  let svc: AssistantService;
  let create: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    prisma = fakePrisma();
    engine = { create: vi.fn(async (_c: any, type: string) => ({ id: 'doc1', docNo: `SP/${type}/26-27/0099` })) };
    const search = { search: vi.fn(async () => [{ kind: 'customer', label: 'Gujarat Power Transmission Ltd.', sub: 'GSTIN 24AABCG1234A1ZJ', href: '/masters/customers/cust1' }]) };
    svc = new AssistantService(prisma as any, engine, search as any, {} as any, {} as any, {} as any, {} as any);
    create = vi.fn();
    svc.useClient({ beta: { messages: { create: create as any } } });
  });

  it('looks things up, proposes a draft, and saves nothing until the user confirms', async () => {
    create
      .mockResolvedValueOnce(msg([{ type: 'thinking', thinking: '', signature: 's' }, { type: 'tool_use', id: 't1', name: 'search_erp', input: { query: 'GPTL' } }], 'tool_use'))
      .mockResolvedValueOnce(msg([{ type: 'tool_use', id: 't2', name: 'propose_draft', input: { type: 'QTN', customerId: 'cust1', fields: { kind: 'NEW', subject: 'OFM 6000 LPH' }, lines: [{ description: 'Oil filtration machine 6000 LPH', qty: '1', rate: '1850000' }], summary: 'Quotation for one 6000 LPH machine' } }], 'tool_use'))
      .mockResolvedValueOnce(msg([{ type: 'text', text: 'I have prepared the quotation. Check the price, then click Create draft.' }], 'end_turn'));

    const r = await svc.chat(ctx(), { message: 'Make a quotation for GPTL, one 6000 LPH machine at 18.5 lakh' });
    expect(r.reply).toMatch(/Create draft/);
    expect(r.steps.map((s) => s.tool)).toEqual(['search_erp', 'propose_draft']);
    expect(r.proposals).toHaveLength(1);
    expect(r.proposals[0]).toMatchObject({ type: 'QTN', partyName: 'Gujarat Power Transmission Ltd.', status: 'PROPOSED', totals: { taxable: '1850000.00', tax: '333000.00', total: '2183000.00' } });
    expect(engine.create).not.toHaveBeenCalled();

    // requests: system prompt cached, tools sent, no sampling params; the thinking block is replayed unchanged
    const first = create.mock.calls[0]![0];
    expect(first.system[0].cache_control).toEqual({ type: 'ephemeral' });
    expect(first.tools.map((t: any) => t.name)).toContain('propose_draft');
    expect(first.temperature).toBeUndefined();
    const second = create.mock.calls[1]![0];
    expect(second.messages[1].content[0]).toEqual({ type: 'thinking', thinking: '', signature: 's' });
    expect(second.messages[2].content[0]).toMatchObject({ type: 'tool_result', tool_use_id: 't1' });

    // every Claude call is logged with the user
    expect(prisma.logs.filter((l) => l.action === 'assistant.chat')).toHaveLength(3);
    expect(prisma.logs[0]).toMatchObject({ userId: 'u1', provider: 'anthropic', success: true });

    // the user's click creates a DRAFT flagged as AI-drafted
    const done = await svc.confirm(ctx(), r.proposals[0]!.id);
    expect(engine.create).toHaveBeenCalledWith(expect.anything(), 'QTN', expect.objectContaining({ customerId: 'cust1' }), { isAiDrafted: true });
    expect(done).toMatchObject({ status: 'CREATED', docNo: 'SP/QTN/26-27/0099' });
    await expect(svc.confirm(ctx(), r.proposals[0]!.id)).rejects.toThrow(/Already created/);
    expect(prisma.logs.some((l) => l.action === 'assistant.draft_created')).toBe(true);
  });

  it('refuses drafts the user may not create and vouchers the assistant may not touch', async () => {
    const conv = await prisma.aiConversation.create({ data: { userId: 'u1' } });
    const noCreate = await svc.runTool(ctx(['ai:view', 'sales:view']), conv.id, 'propose_draft', { type: 'QTN', customerId: 'cust1', lines: [{ description: 'x', qty: '1', rate: '1' }], summary: 's' });
    expect(noCreate.ok).toBe(false);
    expect(noCreate.content).toMatch(/permission/);
    const receipt = await svc.runTool(ctx(), conv.id, 'propose_draft', { type: 'RCPT', customerId: 'cust1', summary: 's' });
    expect(receipt.ok).toBe(false);
    const invented = await svc.runTool(ctx(), conv.id, 'propose_draft', { type: 'QTN', customerId: 'made-up', fields: { kind: 'NEW' }, lines: [{ description: 'x', qty: '1', rate: '1' }], summary: 's' });
    expect(invented.content).toMatch(/does not exist/);
    expect(prisma.msgs.filter((m) => m.role === 'SYSTEM')).toHaveLength(0);
  });

  it('another user cannot confirm my proposal', async () => {
    const conv = await prisma.aiConversation.create({ data: { userId: 'u1' } });
    const p = await svc.runTool(ctx(), conv.id, 'propose_draft', { type: 'QTN', customerId: 'cust1', fields: { kind: 'NEW' }, lines: [{ description: 'x', qty: '1', rate: '1' }], summary: 's' });
    const other = { ...ctx(), user: { ...ctx().user, id: 'u2' } };
    await expect(svc.confirm(other, p.proposal!.id)).rejects.toThrow(/not found/i);
  });

  it('handles a refusal without running tools', async () => {
    create.mockResolvedValueOnce({ ...msg([], 'refusal'), stop_details: { type: 'refusal', category: 'cyber', explanation: null } });
    const r = await svc.chat(ctx(), { message: 'something odd' });
    expect(r.reply).toMatch(/can't help/);
    expect(r.steps).toHaveLength(0);
    expect(prisma.logs[0]!.metadata.refusal).toMatchObject({ category: 'cyber' });
  });

  it('needs ai:view', async () => {
    await expect(svc.chat(ctx(['sales:view']), { message: 'hi' })).rejects.toThrow(/ai:view/);
  });
});

describe('AssistantService (OpenAI-compatible provider / NVIDIA NIM)', () => {
  const prevEnv = {
    AI_ENABLED: process.env.AI_ENABLED,
    AI_API_KEY: process.env.AI_API_KEY,
    AI_BASE_URL: process.env.AI_BASE_URL,
    AI_MODEL: process.env.AI_MODEL,
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  };

  beforeEach(() => {
    process.env.AI_ENABLED = 'true';
    process.env.AI_API_KEY = 'nvapi-test-key';
    process.env.AI_BASE_URL = 'https://integrate.api.nvidia.com/v1/';
    process.env.AI_MODEL = 'nvidia/nemotron-3.5-lightning-30b-a3b';
    delete process.env.ANTHROPIC_API_KEY;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    for (const [k, v] of Object.entries(prevEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });

  it('reads OpenAI-compatible settings and generates text via OpenAiLlmProvider', async () => {
    expect(openAiSettings()).toEqual({
      enabled: true,
      apiKey: 'nvapi-test-key',
      baseUrl: 'https://integrate.api.nvidia.com/v1',
      model: 'nvidia/nemotron-3.5-lightning-30b-a3b',
    });

    const fetchMock = vi.fn(async () => new Response(JSON.stringify({
      model: 'nvidia/nemotron-3.5-lightning-30b-a3b',
      choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: 'Hello from NIM' } }],
      usage: { prompt_tokens: 12, completion_tokens: 5 },
    }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const provider = new OpenAiLlmProvider();
    expect(provider.available).toBe(true);
    const out = await provider.generate({ messages: [{ role: 'user', content: 'Hi' }] });
    expect(out).toEqual({
      content: 'Hello from NIM',
      provider: 'openai',
      model: 'nvidia/nemotron-3.5-lightning-30b-a3b',
      inputTokens: 12,
      outputTokens: 5,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://integrate.api.nvidia.com/v1/chat/completions',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ Authorization: 'Bearer nvapi-test-key' }),
      }),
    );
  });

  it('runs the OpenAI-compatible tool loop and logs provider=openai', async () => {
    const prisma = fakePrisma();
    const engine = { create: vi.fn(async (_c: any, type: string) => ({ id: 'doc2', docNo: `SP/${type}/26-27/0100` })) };
    const search = { search: vi.fn(async () => [{ kind: 'customer', label: 'Gujarat Power Transmission Ltd.', sub: 'GSTIN 24AABCG1234A1ZJ', href: '/masters/customers/cust1' }]) };
    const svc = new AssistantService(prisma as any, engine, search as any, {} as any, {} as any, {} as any, {} as any);

    expect(svc.status(ctx())).toEqual({
      enabled: true,
      model: 'nvidia/nemotron-3.5-lightning-30b-a3b',
      canUse: true,
    });

    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        model: 'nvidia/nemotron-3.5-lightning-30b-a3b',
        choices: [{
          finish_reason: 'tool_calls',
          message: {
            role: 'assistant',
            content: null,
            tool_calls: [{ id: 'tc1', type: 'function', function: { name: 'search_erp', arguments: JSON.stringify({ query: 'Gujarat Power' }) } }],
          },
        }],
        usage: { prompt_tokens: 40, completion_tokens: 10 },
      }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        model: 'nvidia/nemotron-3.5-lightning-30b-a3b',
        choices: [{
          finish_reason: 'tool_calls',
          message: {
            role: 'assistant',
            content: null,
            tool_calls: [{
              id: 'tc2',
              type: 'function',
              function: {
                name: 'propose_draft',
                arguments: JSON.stringify({
                  type: 'QTN',
                  customerId: 'cust1',
                  fields: { kind: 'NEW' },
                  lines: [{ description: '2000 LPH Machine', qty: '1', rate: '1850000' }],
                  summary: 'Draft quote for Gujarat Power',
                }),
              },
            }],
          },
        }],
        usage: { prompt_tokens: 60, completion_tokens: 20 },
      }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        model: 'nvidia/nemotron-3.5-lightning-30b-a3b',
        choices: [{
          finish_reason: 'stop',
          message: { role: 'assistant', content: 'I prepared a quotation draft. Click Create draft to save.' },
        }],
        usage: { prompt_tokens: 80, completion_tokens: 15 },
      }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const res = await svc.chat(ctx(), { message: 'Draft a quotation for Gujarat Power' });
    expect(res.reply).toContain('prepared a quotation draft');
    expect(res.steps.map((s) => s.tool)).toEqual(['search_erp', 'propose_draft']);
    expect(res.proposals).toHaveLength(1);
    expect(prisma.logs[0]!.provider).toBe('openai');
    expect(prisma.logs[0]!.model).toBe('nvidia/nemotron-3.5-lightning-30b-a3b');
    expect(engine.create).not.toHaveBeenCalled();

    const confirmed = await svc.confirm(ctx(), res.proposals[0]!.id);
    expect(confirmed).toMatchObject({ status: 'CREATED', docNo: 'SP/QTN/26-27/0100' });
  });
});
