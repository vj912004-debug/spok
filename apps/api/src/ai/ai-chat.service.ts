import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import type { AuthUser } from '../common/decorators/current-user.decorator.js';
import { AiToolsService } from './ai-tools.service.js';
import { AiSettingsService } from './ai-settings.service.js';
import { LLM_PROVIDER, type LlmProvider } from './providers/llm.types.js';
import { AiChatDto } from './dto/ai.dto.js';
import { detectIndiaLocale, indiaLanguageInstruction } from './india-locale.js';
import { formatGuideReply, isHowToQuestion, matchProductGuide } from './product-guides.js';
import { looksLikeModelPlanning, stripPlanningNoise } from './reply-sanitize.js';
import { SUMESH_ERP_KNOWLEDGE } from './erp-knowledge.js';

@Injectable()
export class AiChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tools: AiToolsService,
    private readonly audit: AuditService,
    private readonly settings: AiSettingsService,
    @Inject(LLM_PROVIDER) private readonly llm: LlmProvider,
  ) {}

  async listConversations(user: AuthUser) {
    const rows = await this.prisma.aiConversation.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: 'desc' },
      take: 30,
      select: {
        id: true,
        title: true,
        module: true,
        updatedAt: true,
        createdAt: true,
        _count: { select: { messages: true } },
      },
    });
    return {
      items: rows.map((r) => ({
        id: r.id,
        title: r.title || 'Chat',
        module: r.module,
        updatedAt: r.updatedAt,
        createdAt: r.createdAt,
        messageCount: r._count.messages,
      })),
    };
  }

  async getConversation(user: AuthUser, id: string) {
    const conversation = await this.prisma.aiConversation.findFirst({
      where: { id, userId: user.id },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
          take: 250,
        },
      },
    });
    if (!conversation) return { error: 'Conversation not found' };
    return {
      id: conversation.id,
      title: conversation.title,
      module: conversation.module,
      updatedAt: conversation.updatedAt,
      messages: conversation.messages.map((m) => {
        const tool = (m.toolCalls || {}) as {
          tool?: string;
          summary?: string;
          navigateTo?: { href: string; label: string } | null;
        };
        const citations = Array.isArray(m.citations) ? m.citations : m.citations || [];
        return {
          id: m.id,
          role: m.role === 'USER' ? 'user' : m.role === 'ASSISTANT' ? 'assistant' : 'assistant',
          content: m.content,
          citations,
          navigateTo: tool.navigateTo || null,
          tool: tool.tool || null,
          createdAt: m.createdAt,
        };
      }),
    };
  }

  async chat(user: AuthUser, dto: AiChatDto) {
    const org = await this.settings.assertOrgEnabled();
    if (!org.enabled) {
      return {
        disabled: true,
        autonomyLevel: org.autonomyLevel,
        reply:
          'AI is disabled in organization settings. An admin can enable it under Settings → AI. ERP tools remain available without AI.',
      };
    }
    if (org.autonomyLevel >= 5) {
      return {
        disabled: true,
        autonomyLevel: org.autonomyLevel,
        reply:
          'Autonomy level 5 (fully autonomous execution) is not enabled in this deployment. Lower the level in Settings → AI (max assist is level 3–4 draft suggestions).',
      };
    }

    const conversation = dto.conversationId
      ? await this.prisma.aiConversation.findFirst({
          where: { id: dto.conversationId, userId: user.id },
        })
      : await this.prisma.aiConversation.create({
          data: {
            userId: user.id,
            module: dto.module,
            title: dto.message.slice(0, 80),
          },
        });

    if (!conversation) {
      return {
        disabled: false,
        error: 'Conversation not found',
        reply: 'Conversation not found.',
      };
    }

    await this.prisma.aiMessage.create({
      data: {
        conversationId: conversation.id,
        role: 'USER',
        content: dto.message,
      },
    });

    const toolResult = await this.tools.answerFromIntent(user, dto.message, {
      entityType: dto.entityType,
      entityId: dto.entityId,
    });

    let reply: string;
    let provider = 'tools';
    let model = 'intent-router';
    let inputTokens: number | undefined;
    let outputTokens: number | undefined;
    let llmUsed = false;

    const locale = detectIndiaLocale(dto.message, dto.locale);
    const qLower = dto.message.toLowerCase();
    const conceptualAsk =
      /\b(why|what is|what's|whats|difference|farak|farq|explain|meaning|when should|su che|shu che)\b/i.test(
        qLower,
      ) && !/\b(how (do i|to)|kaise|kevi rite|sikhvado|banaye|create a|steps)\b/i.test(qLower);
    const clearHowTo =
      toolResult?.tool === 'product_guide' &&
      !conceptualAsk &&
      (isHowToQuestion(dto.message) ||
        /sikhvado|sikhavo|teach me|how to use|software kevi|use karu|beginner|mane sikh/.test(qLower));

    // City lists are answered from the database text so another city cannot be mixed in.
    if (toolResult?.tool === 'customers_by_city') {
      reply = toolResult.summary;
      provider = 'tools';
      model = 'city-lookup';
    } else if (clearHowTo && toolResult) {
      const data = (toolResult.data || {}) as {
        title?: string;
        steps?: string[];
        tips?: string[];
      };
      reply = formatGuideReply(locale, {
        title: data.title || 'Sumesh guide',
        steps: Array.isArray(data.steps) ? data.steps : [],
        tips: Array.isArray(data.tips) ? data.tips : [],
        hrefLabel: toolResult.navigateTo?.label,
      });
      if (!data.steps?.length) reply = toolResult.summary;
      provider = 'tools';
      model = 'product-guide';
    } else if (this.llm.available) {
      const history = await this.prisma.aiMessage.findMany({
        where: { conversationId: conversation.id },
        orderBy: { createdAt: 'desc' },
        take: 8,
      });
      const historyMsgs = history
        .reverse()
        .filter((m) => m.role === 'USER' || m.role === 'ASSISTANT')
        .slice(0, -1) // current user message already stored; avoid duplicating last
        .map((m) => ({
          role: (m.role === 'USER' ? 'user' : 'assistant') as 'user' | 'assistant',
          content: m.content.slice(0, 1500),
        }));

      const toolBlock = toolResult
        ? `LIVE ERP LOOKUP (${toolResult.tool}):\n${toolResult.summary}\nData JSON:\n${JSON.stringify(toolResult.data ?? {}, null, 2).slice(0, 8000)}`
        : 'No live record lookup for this question. Answer from Sumesh ERP product knowledge. If they need live numbers, ask them to name a customer/city/document or say “insights for …”.';

      try {
        const generated = await this.llm.generate({
          temperature: 0.35,
          maxTokens: 1600,
          messages: [
            {
              role: 'system',
              content: `You are the personal AI assistant for Sumesh Petroleum ERP (India). You answer ANY employee question about this software, their work in it, India GST/business context for this product, or how to use screens — not only fixed commands.
Role: ${user.roleCode}. Screen: module=${dto.module || 'general'}; entity=${dto.entityType || 'none'}:${dto.entityId || 'none'}.
${indiaLanguageInstruction(locale)}

PRODUCT KNOWLEDGE:
${SUMESH_ERP_KNOWLEDGE}

RULES:
1. Answer the question directly in clear language. Be helpful and conversational.
2. Output ONLY the employee-facing answer — never planning, "Identify Core Task", tool names, or chain-of-thought.
3. Live money/GST/stock/document numbers: ONLY from LIVE ERP LOOKUP JSON. Never invent figures.
4. If the lookup names a city, talk only about that city. If it says there are no clients there, say so. Never fill the answer with customers from other cities.
5. Be talkative. Answer the question they actually asked, including how the software works, even when there is no record lookup.
6. Assist only — never approve, post stock, create POs, or send messages yourself.
7. Menu/path names stay in English as in the app.
8. If unsure of a live balance, say so and suggest a precise ask (e.g. “insights for GPTL”).`,
            },
            ...historyMsgs,
            {
              role: 'user',
              content: `Employee asks:\n${dto.message}\n\n${toolBlock}\n\nYour answer:`,
            },
          ],
        });
        reply = this.cleanAssistantReply(
          generated.content,
          toolResult?.summary || undefined,
          locale,
        );
        provider = generated.provider;
        model = generated.model;
        inputTokens = generated.inputTokens;
        outputTokens = generated.outputTokens;
        llmUsed = true;
      } catch (err) {
        reply =
          toolResult?.summary ||
          `I could not reach the language model.${err instanceof Error ? ` (${err.message})` : ''}`;
        await this.logUsage(user.id, conversation.id, 'chat', false, String(err));
      }
    } else {
      reply = this.localConversation(dto.message, toolResult, locale);
    }

    const assistantMessage = await this.prisma.aiMessage.create({
      data: {
        conversationId: conversation.id,
        role: 'ASSISTANT',
        content: reply,
        citations: toolResult?.citations
          ? (JSON.parse(JSON.stringify(toolResult.citations)) as object)
          : undefined,
        toolCalls: toolResult
          ? (JSON.parse(
              JSON.stringify({
                tool: toolResult.tool,
                summary: toolResult.summary,
                navigateTo: toolResult.navigateTo || null,
              }),
            ) as object)
          : undefined,
      },
    });

    await this.logUsage(user.id, conversation.id, 'chat', true, null, {
      provider,
      model,
      inputTokens,
      outputTokens,
      llmUsed,
      tool: toolResult?.tool,
    });

    await this.audit.log({
      actorId: user.id,
      module: 'ai',
      action: 'CHAT',
      entityType: 'AiConversation',
      entityId: conversation.id,
    });

    return {
      conversationId: conversation.id,
      messageId: assistantMessage.id,
      reply,
      citations: toolResult?.citations || [],
      tool: toolResult?.tool || null,
      data: toolResult?.data ?? null,
      navigateTo: toolResult?.navigateTo || null,
      llmAvailable: this.llm.available,
      llmUsed,
    };
  }

  /** Spoken answer when the language model is off. Still answers the question from live lookups and product guides. */
  private localConversation(
    message: string,
    tool: { summary: string } | null,
    locale: 'en' | 'hi' | 'gu',
  ): string {
    if (tool?.summary && tool.summary.length > 20) return tool.summary;
    const q = message.trim();
    const lower = q.toLowerCase();
    if (/^(hi|hello|hey|namaste|namaskar|kem cho|good (morning|afternoon|evening))\b/.test(lower)) {
      if (locale === 'hi') {
        return 'नमस्ते। मैं सुमेश पेट्रोलियम ERP में आपकी बात सुन सकता हूँ — कोई शहर के क्लाइंट, ऑर्डर, स्टॉक, सर्विस, रेंटल, या कोई स्क्रीन कैसे चलती है। क्या पूछना है?';
      }
      if (locale === 'gu') {
        return 'નમસ્તે. હું સુમેશ પેટ્રોલિયમ ERP વિશે વાત કરી શકું — કોઈ શહેરના ક્લાયન્ટ, ઓર્ડર, સ્ટોક, સર્વિસ, રેન્ટલ, અથવા સ્ક્રીન કેવી રીતે ચાલે. શું પૂછશો?';
      }
      return 'Hi. Ask me anything about this ERP. I can list clients in a city, open an order, explain a screen, or talk through manufacturing, service, and rental. What do you want?';
    }
    const guide = matchProductGuide(message);
    if (guide) {
      return formatGuideReply(locale, {
        title: guide.title,
        steps: guide.steps,
        tips: guide.tips || [],
      });
    }
    return `I can answer questions about Sumesh Petroleum and about the records you are allowed to see. You asked: “${q.slice(0, 180)}”. I do not have a matching document for that exact wording. Say it as a full question — “show me all Surat client details”, “what is a goods receipt”, or “how do I make a quotation” — and I will reply in full. I will not invent GST, stock, or money.`;
  }

  /** Drop leaked chain-of-thought / prompt meta from model output. */
  private cleanAssistantReply(
    raw: string,
    fallback?: string,
    locale?: 'en' | 'hi' | 'gu',
  ): string {
    let text = stripPlanningNoise(raw || '');
    if (looksLikeModelPlanning(text) || looksLikeModelPlanning(raw || '')) {
      text = '';
    }

    const tooThin =
      !text ||
      text.length < 40 ||
      /^ask me anything about sumesh/i.test(text) ||
      /^try questions like/i.test(text);

    if (tooThin) {
      if (fallback && fallback.length > 20) {
        if (locale === 'gu') return `સુમેશ પેટ્રોલિયમ ERP:\n\n${fallback}`;
        if (locale === 'hi') return `सुमेश पेट्रोलियम ERP:\n\n${fallback}`;
        return fallback;
      }
      return locale === 'gu'
        ? 'હું તમારો સુમેશ ERP AI છું. પૂછો: “sales order kevi rite banavu?”, “insights for GPTL”.'
        : locale === 'hi'
          ? 'मैं आपका सुमेश ERP AI हूँ। पूछें: “sales order kaise banaye?”, “insights for GPTL”.'
          : 'I am your Sumesh ERP AI. Ask how-tos or insights for your live data.';
    }
    return text;
  }

  private async logUsage(
    userId: string,
    conversationId: string | null,
    action: string,
    success: boolean,
    error: string | null,
    meta?: Record<string, unknown>,
  ) {
    await this.prisma.aiUsageLog.create({
      data: {
        userId,
        conversationId: conversationId || undefined,
        action,
        success,
        error: error || undefined,
        provider: (meta?.provider as string) || undefined,
        model: (meta?.model as string) || undefined,
        inputTokens: (meta?.inputTokens as number) || undefined,
        outputTokens: (meta?.outputTokens as number) || undefined,
        metadata: meta ? (JSON.parse(JSON.stringify(meta)) as object) : undefined,
      },
    });
  }
}
