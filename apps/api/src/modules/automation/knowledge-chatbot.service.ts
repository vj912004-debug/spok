import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../../audit/audit.service.js';
import { claudeClient, claudeSettings, replyText } from '../../ai/providers/claude.provider.js';
import { openAiChatCompletion, openAiSettings } from '../../ai/providers/openai.provider.js';
import { BusinessError, notFound } from '../../core/business-error.js';
import { type Ctx } from '../../core/company-context.js';
import { wrapUntrustedExternal } from './automation-crypto.util.js';

function extractReadableText(buf: Buffer, mimeType: string, fileName: string): string {
  const lower = `${mimeType} ${fileName}`.toLowerCase();
  if (lower.includes('text') || lower.endsWith('.md') || lower.endsWith('.csv') || lower.endsWith('.json')) {
    return buf.toString('utf8').replace(/\u0000/g, '').trim();
  }
  // Safe text extraction from binary Office/PDF buffers without crashing on binary bytes
  return buf
    .toString('latin1')
    .replace(/[^\x20-\x7E\r\n]/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 120_000);
}

function chunkText(text: string, size = 900, overlap = 120): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const chunks: string[] = [];
  let idx = 0;
  while (idx < clean.length && chunks.length < 200) {
    chunks.push(clean.slice(idx, idx + size));
    idx += Math.max(200, size - overlap);
  }
  return chunks;
}

@Injectable()
export class KnowledgeChatbotService {
  private readonly dir = resolve(process.env.UPLOAD_DIR || './uploads', 'knowledge-docs');

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  listDocs(ctx: Ctx, opts?: { category?: string; status?: string }) {
    const canSeeConfidential =
      ctx.user.roleCode === 'SUPER_ADMIN' ||
      ctx.user.permissions.includes('finance:view') ||
      ctx.user.permissions.includes('hr:edit');

    return this.prisma.knowledgeDoc.findMany({
      where: {
        ...(opts?.category ? { category: opts.category } : {}),
        ...(opts?.status ? { status: opts.status } : {}),
        ...(canSeeConfidential ? {} : { isConfidential: false }),
      },
      orderBy: [{ updatedAt: 'desc' }],
      select: {
        id: true,
        title: true,
        category: true,
        module: true,
        fileName: true,
        version: true,
        status: true,
        isConfidential: true,
        approvedAt: true,
        updatedAt: true,
      },
      take: 200,
    });
  }

  async uploadDoc(
    ctx: Ctx,
    params: {
      title: string;
      category?: string;
      module?: string;
      isConfidential?: boolean;
      rawText?: string;
      file?: { originalname: string; mimetype: string; buffer: Buffer };
    },
  ) {
    if (!params.title?.trim()) throw new BusinessError('Document title is required.');
    mkdirSync(this.dir, { recursive: true });
    const fileName = params.file?.originalname || `${params.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    const mimeType = params.file?.mimetype || 'text/plain';
    const contentText = params.rawText?.trim() || (params.file ? extractReadableText(params.file.buffer, mimeType, fileName) : '');
    if (!contentText) throw new BusinessError('Document contained no readable text. Upload a text, CSV, Markdown, PDF, or Office file.');

    const storagePath = join(this.dir, `${Date.now()}-${fileName.replace(/[^\w.-]+/g, '_')}`);
    writeFileSync(storagePath, params.file?.buffer ?? Buffer.from(contentText, 'utf8'));

    const existing = await this.prisma.knowledgeDoc.findFirst({ where: { title: params.title.trim() }, orderBy: { version: 'desc' } });
    const version = (existing?.version ?? 0) + 1;

    const doc = await this.prisma.knowledgeDoc.create({
      data: {
        title: params.title.trim(),
        category: params.category || 'SOP',
        module: params.module || null,
        fileName,
        mimeType,
        storagePath,
        version,
        status: 'PENDING',
        isConfidential: Boolean(params.isConfidential),
        uploadedById: ctx.user.id,
        contentText,
      },
    });
    await this.audit.log({ actorId: ctx.user.id, module: 'automation', action: 'KB_DOC_UPLOAD', entityType: 'KnowledgeDoc', entityId: doc.id, after: { title: doc.title, version } });
    return doc;
  }

  /** Approves a Knowledge Base document and rebuilds its searchable RAG chunks. */
  async approveDoc(ctx: Ctx, id: string) {
    const doc = await this.prisma.knowledgeDoc.findUnique({ where: { id } });
    if (!doc) throw notFound('Knowledge document');
    const chunks = chunkText(doc.contentText ?? '');
    await this.prisma.knowledgeChunk.deleteMany({ where: { docId: id } });
    if (chunks.length) {
      await this.prisma.knowledgeChunk.createMany({
        data: chunks.map((content, chunkIndex) => ({ docId: id, chunkIndex, content })),
      });
    }
    const updated = await this.prisma.knowledgeDoc.update({
      where: { id },
      data: { status: 'APPROVED', approvedById: ctx.user.id, approvedAt: new Date() },
    });
    await this.audit.log({ actorId: ctx.user.id, module: 'automation', action: 'KB_DOC_APPROVE', entityType: 'KnowledgeDoc', entityId: id, after: { chunks: chunks.length } });
    return { ...updated, chunkCount: chunks.length };
  }

  async archiveDoc(ctx: Ctx, id: string) {
    const doc = await this.prisma.knowledgeDoc.findUnique({ where: { id } });
    if (!doc) throw notFound('Knowledge document');
    await this.prisma.knowledgeChunk.deleteMany({ where: { docId: id } });
    return this.prisma.knowledgeDoc.update({ where: { id }, data: { status: 'ARCHIVED' } });
  }

  /** Internal Office AI Chatbot using ONLY approved KB chunks, HelpArticles, and non-confidential tasks/ERP data. */
  async askChatbot(ctx: Ctx, question: string) {
    const q = question.trim();
    if (!q) throw new BusinessError('Enter a question.');

    // Hard privacy barrier: confidential salaries / financial secrets blocked for non-privileged roles
    const canSeeFinanceOrPayroll =
      ctx.user.roleCode === 'SUPER_ADMIN' ||
      ctx.user.permissions.includes('finance:view') ||
      ctx.user.permissions.includes('hr:edit');

    if (/\b(salary|salaries|payroll|ctc|bank balance|profit margin|director pay)\b/i.test(q) && !canSeeFinanceOrPayroll) {
      return {
        answer: 'I cannot share salary, payroll, or confidential financial information. Your current role does not have access to confidential management/HR compensation records.',
        sources: [],
        blocked: true,
      };
    }

    const terms = q
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 3)
      .slice(0, 6);

    const [chunks, articles, myTasks] = await Promise.all([
      this.prisma.knowledgeChunk.findMany({
        where: {
          doc: {
            status: 'APPROVED',
            ...(canSeeFinanceOrPayroll ? {} : { isConfidential: false }),
          },
          ...(terms.length ? { OR: terms.map((t) => ({ content: { contains: t, mode: 'insensitive' as const } })) } : {}),
        },
        include: { doc: { select: { id: true, title: true, category: true, version: true } } },
        take: 6,
      }),
      this.prisma.helpArticle.findMany({
        where: {
          isActive: true,
          ...(terms.length ? { OR: terms.map((t) => ({ body: { contains: t, mode: 'insensitive' as const } })) } : {}),
        },
        take: 4,
      }),
      this.prisma.userTask.findMany({
        where: { assigneeId: ctx.user.id, status: { in: ['PENDING', 'IN_PROGRESS'] } },
        orderBy: { dueAt: 'asc' },
        take: 5,
        select: { id: true, title: true, status: true, dueAt: true },
      }),
    ]);

    const sources = [
      ...chunks.map((c) => ({ kind: 'knowledge_doc', id: c.doc.id, title: `${c.doc.title} (v${c.doc.version})`, category: c.doc.category, excerpt: c.content.slice(0, 220) })),
      ...articles.map((a) => ({ kind: 'help_article', id: a.id, title: a.title, category: a.module || 'ERP Guide', excerpt: a.body.slice(0, 220) })),
    ];

    if (!sources.length && !/\b(task|my work|assigned)\b/i.test(q)) {
      return {
        answer: 'I could not find verified information about that in the approved Office Knowledge Base. You can report this gap so an administrator uploads the relevant SOP or policy.',
        sources: [],
        verifiedFound: false,
      };
    }

    const contextBlock = [
      ...chunks.map((c) => wrapUntrustedExternal(`KB:${c.doc.title}`, c.content, 1200)),
      ...articles.map((a) => `[HELP:${a.title}]\n${a.body.slice(0, 1200)}`),
      myTasks.length ? `[USER_OPEN_TASKS]\n${myTasks.map((t) => `- ${t.title} (${t.status})`).join('\n')}` : '',
    ].filter(Boolean).join('\n\n');

    let answer = sources.length
      ? `Based on approved company documents:\n\n${sources.slice(0, 3).map((s) => `• **${s.title}**: ${s.excerpt}...`).join('\n\n')}`
      : `Your open tasks:\n${myTasks.map((t) => `• ${t.title} (${t.status})`).join('\n')}`;

    try {
      const sys = 'You are the Sumesh Petroleum Internal Office Chatbot. Answer strictly from the provided verified sources. Cite document titles clearly. If information is missing, say so plainly. Never invent company policies or salary details.';
      const usr = `Question: ${q}\n\nVerified Company Sources:\n${contextBlock}`;
      if (claudeSettings().enabled) {
        const res = await claudeClient().beta.messages.create({
          model: claudeSettings().model,
          max_tokens: 900,
          system: sys,
          messages: [{ role: 'user', content: usr }],
        });
        const t = replyText(res).trim();
        if (t) answer = t;
      } else if (openAiSettings().enabled) {
        const s = openAiSettings();
        const res = await openAiChatCompletion({
          apiKey: s.apiKey,
          baseUrl: s.baseUrl,
          model: s.model,
          messages: [{ role: 'system', content: sys }, { role: 'user', content: usr }],
          maxTokens: 900,
        });
        const t = (res.choices?.[0]?.message?.content ?? '').trim();
        if (t) answer = t;
      }
    } catch {
      // Deterministic source summary fallback already prepared
    }

    return { answer, sources, verifiedFound: true };
  }

  recordFeedback(ctx: Ctx, body: { question: string; answer: string; helpful: boolean; incorrectReport?: boolean; comment?: string; sources?: unknown }) {
    return this.prisma.chatbotFeedback.create({
      data: {
        userId: ctx.user.id,
        question: body.question,
        answer: body.answer.slice(0, 4000),
        helpful: body.helpful,
        incorrectReport: Boolean(body.incorrectReport),
        comment: body.comment ?? null,
        sources: (body.sources ?? null) as never,
      },
    });
  }

  listFeedback() {
    return this.prisma.chatbotFeedback.findMany({ orderBy: { createdAt: 'desc' }, take: 50 });
  }
}
