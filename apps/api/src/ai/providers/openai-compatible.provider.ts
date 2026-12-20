import { ConfigService } from '@nestjs/config';
import type { LlmGenerateInput, LlmGenerateResult, LlmProvider } from './llm.types.js';

/**
 * OpenAI-compatible chat completions (OpenAI, Azure OpenAI, Groq, local gateways, etc.).
 * Swap provider by changing AI_BASE_URL / AI_MODEL / AI_API_KEY only.
 */
export class OpenAiCompatibleProvider implements LlmProvider {
  readonly name = 'openai-compatible';
  readonly available: boolean;
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly model: string;

  constructor(config: ConfigService) {
    this.apiKey = config.get<string>('AI_API_KEY')?.trim() || '';
    this.baseUrl = (config.get<string>('AI_BASE_URL') || 'https://api.openai.com/v1').replace(/\/$/, '');
    this.model = config.get<string>('AI_MODEL') || 'gpt-4o-mini';
    const enabled = (config.get<string>('AI_ENABLED') || 'false').toLowerCase() === 'true';
    this.available = enabled && Boolean(this.apiKey);
  }

  async generate(input: LlmGenerateInput): Promise<LlmGenerateResult> {
    if (!this.available) {
      throw new Error('LLM provider is not available');
    }

    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        temperature: input.temperature ?? 0.2,
        max_tokens: input.maxTokens ?? 2048,
        messages: input.messages,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as any;
    if (!res.ok) {
      const msg = data?.error?.message || data?.message || `LLM HTTP ${res.status}`;
      throw new Error(msg);
    }

    const message = data?.choices?.[0]?.message || {};
    let content = String(message?.content || '').trim();
    // Drop chain-of-thought / planning dumps from reasoning models
    if (
      /thinking process|<think>|identify core task|follow the structure from the product_guide/i.test(
        content,
      )
    ) {
      content = content
        .replace(/<think>[\s\S]*?<\/think>/gi, '')
        .replace(/here's a thinking process:[\s\S]*/gi, '')
        .trim();
      // If still mostly planning bullets, clear so caller uses ERP tool summary
      if (
        /identify core task|product_guide|beginner-friendly|the rules say|adapt to gujarati/i.test(
          content,
        )
      ) {
        content = '';
      }
    }
    return {
      content: content || '',
      provider: this.name,
      model: this.model,
      inputTokens: data?.usage?.prompt_tokens,
      outputTokens: data?.usage?.completion_tokens,
    };
  }
}
