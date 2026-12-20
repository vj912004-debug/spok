import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from '../common/decorators/current-user.decorator.js';
import { LLM_PROVIDER, type LlmProvider } from './providers/llm.types.js';
import { AiAssistDto } from './dto/ai.dto.js';
import { AiToolsService } from './ai-tools.service.js';

@Injectable()
export class AiAssistService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tools: AiToolsService,
    @Inject(LLM_PROVIDER) private readonly llm: LlmProvider,
  ) {}

  async assist(user: AuthUser, dto: AiAssistDto) {
    // Permission gates by assist type
    const gate: Record<string, string> = {
      customer_organize: 'customers:edit',
      quotation_description: 'quotations:edit',
      service_report: 'service:edit',
      followup_message: 'leads:edit',
      purchase_description: 'purchase:edit',
      lead_score: 'leads:view',
      payment_reminder: 'finance:view',
    };
    const needed = gate[dto.assistType];
    if (needed && !this.tools.can(user, needed) && !this.tools.can(user, needed.replace(':edit', ':create'))) {
      return {
        draft: null,
        warning: `Missing permission for ${dto.assistType}`,
        llmUsed: false,
      };
    }

    if (dto.assistType === 'lead_score') {
      const scored = await this.tools.leadScoring(user);
      return {
        draft: scored.data ?? scored.summary,
        note: `${scored.summary} Suggestion only — review before changing lead priority/status.`,
        llmUsed: false,
        confidence: 0.72,
        confidenceLabel: 'rule-based',
        sources: [{ type: 'tool', label: 'leadScoring', detail: 'Open leads from Nest CRM' }],
      };
    }


    const prompts: Record<string, string> = {
      customer_organize:
        'Organize the following customer notes into structured fields: companyName, billingAddress, billingCity, billingState, industry, notes. Return JSON only.',
      quotation_description:
        'Write a professional industrial quotation line description for Sumesh Petroleum filtration/equipment. Keep under 80 words. Return plain text.',
      service_report:
        'Convert rough field engineer notes into a professional service report for the customer. Include work performed, observations, and recommendations. Return plain text.',
      followup_message:
        'Draft a polite CRM follow-up WhatsApp/email message for a B2B industrial customer in India. Do not invent prices. Mark as DRAFT. Return plain text.',
      purchase_description:
        'Draft a concise purchase order line description from the notes. Return plain text.',
      payment_reminder:
        'Draft a polite payment reminder email for outstanding invoices. Do not threaten. Mark as DRAFT. Return plain text.',
    };

    const system = prompts[dto.assistType] || 'Help the ERP user draft content. Return draft text only.';

    if (!this.llm.available) {
      const fallback = this.templateFallback(dto.assistType, dto.input);
      await this.prisma.aiUsageLog.create({
        data: {
          userId: user.id,
          action: `assist:${dto.assistType}`,
          success: true,
          provider: 'template',
          metadata: { llmUsed: false },
        },
      });
      return {
        draft: fallback,
        note: 'AI model offline — template draft generated. Review before saving.',
        llmUsed: false,
        confidence: 0.45,
        confidenceLabel: 'template',
        sources: [
          { type: 'template', label: dto.assistType, detail: 'Local template fallback' },
          { type: 'input', label: 'user input', detail: (dto.input || '').slice(0, 120) },
        ],
      };
    }

    try {
      const result = await this.llm.generate({
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: dto.input },
        ],
        temperature: 0.3,
      });
      await this.prisma.aiUsageLog.create({
        data: {
          userId: user.id,
          action: `assist:${dto.assistType}`,
          success: true,
          provider: result.provider,
          model: result.model,
          inputTokens: result.inputTokens,
          outputTokens: result.outputTokens,
        },
      });
      return {
        draft: result.content,
        note: 'AI draft only — review and edit before saving or sending.',
        llmUsed: true,
        confidence: 0.68,
        confidenceLabel: 'model draft',
        sources: [
          { type: 'model', label: result.model || result.provider, detail: 'LLM generation' },
          { type: 'input', label: 'user input', detail: (dto.input || '').slice(0, 120) },
        ],
      };
    } catch (err) {
      await this.prisma.aiUsageLog.create({
        data: {
          userId: user.id,
          action: `assist:${dto.assistType}`,
          success: false,
          error: err instanceof Error ? err.message : String(err),
        },
      });
      return {
        draft: this.templateFallback(dto.assistType, dto.input),
        note: 'LLM failed — fell back to template draft.',
        llmUsed: false,
        confidence: 0.4,
        confidenceLabel: 'template fallback',
        sources: [{ type: 'template', label: dto.assistType, detail: 'Error fallback' }],
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  private templateFallback(type: string, input: string) {
    const trimmed = input.trim().slice(0, 500);
    switch (type) {
      case 'quotation_description':
        return `Industrial equipment supply as per Sumesh Petroleum specifications. Scope: ${trimmed || 'as discussed'}. Includes standard documentation and pre-dispatch inspection.`;
      case 'service_report':
        return `Service visit report\n\nWork performed:\n${trimmed || '—'}\n\nObservations:\n- Equipment condition reviewed on site.\n\nRecommendations:\n- Schedule follow-up maintenance as per AMC/OEM guidelines.\n\n(Draft — engineer to complete before customer sign-off.)`;
      case 'followup_message':
        return `Dear Sir/Madam,\n\nGreetings from Sumesh Petroleum Pvt. Ltd., Vadodara.\n\nWe are following up regarding: ${trimmed || 'our recent discussion'}.\nPlease let us know a convenient time to connect.\n\nRegards,\nSumesh Petroleum Sales Team\n(DRAFT — not sent)`;
      case 'payment_reminder':
        return `Dear Accounts Team,\n\nThis is a polite reminder regarding outstanding invoices related to: ${trimmed || 'your account'}.\nKindly arrange payment at the earliest or share the expected remittance date.\n\nRegards,\nAccounts — Sumesh Petroleum\n(DRAFT — not sent)`;
      case 'customer_organize':
        return JSON.stringify(
          {
            companyName: trimmed.split('\n')[0] || '',
            notes: trimmed,
            billingState: 'Gujarat',
            billingCity: 'Vadodara',
          },
          null,
          2,
        );
      default:
        return trimmed;
    }
  }
}
