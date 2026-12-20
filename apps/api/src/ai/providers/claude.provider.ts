import Anthropic from '@anthropic-ai/sdk';
import type { LlmGenerateInput, LlmGenerateResult, LlmProvider } from './llm.types.js';

/**
 * Claude, server-side only. The key comes from ANTHROPIC_API_KEY in the API server's environment
 * and never reaches the browser. AI_ENABLED=false switches every AI feature off; the ERP keeps working.
 */
export const claudeSettings = () => ({
  enabled: (process.env.AI_ENABLED || 'false').toLowerCase() === 'true' && Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
  model: process.env.AI_MODEL?.trim() || 'claude-opus-5-5',
  effort: (process.env.AI_EFFORT?.trim() || 'medium') as 'low' | 'medium' | 'high' | 'xhigh' | 'max',
  /** Re-run a declined request on a fallback model (Claude API only; set AI_FALLBACKS=off on platforms without it). */
  fallbacks: (process.env.AI_FALLBACKS || 'on').toLowerCase() !== 'off',
});

export function claudeClient() {
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY?.trim(), timeout: 120_000, maxRetries: 2 });
}

/** Text of a response, or a short note when the model declined. */
export function replyText(msg: Anthropic.Beta.BetaMessage): string {
  if (msg.stop_reason === 'refusal') return 'I can\'t help with that request.';
  return msg.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text').map((b) => b.text).join('\n').trim();
}

/** Adapter for the older assistant helpers (drafting text, next actions). */
export class ClaudeLlmProvider implements LlmProvider {
  readonly name = 'anthropic';
  readonly available: boolean;
  private readonly client: Anthropic;
  private readonly cfg = claudeSettings();

  constructor() {
    this.available = this.cfg.enabled;
    this.client = claudeClient();
  }

  async generate(input: LlmGenerateInput): Promise<LlmGenerateResult> {
    if (!this.available) throw new Error('Claude is not configured');
    const system = input.messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
    const messages: Anthropic.Beta.BetaMessageParam[] = input.messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));
    const res = await this.client.beta.messages.create({
      model: this.cfg.model,
      // room for adaptive thinking on top of the answer
      max_tokens: Math.max(input.maxTokens ?? 0, 8000),
      output_config: { effort: 'low' },
      ...(system ? { system } : {}),
      messages,
      ...(this.cfg.fallbacks ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
    });
    return { content: replyText(res), provider: this.name, model: res.model, inputTokens: res.usage.input_tokens, outputTokens: res.usage.output_tokens };
  }
}
