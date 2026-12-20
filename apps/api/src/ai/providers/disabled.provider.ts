import type { LlmGenerateInput, LlmGenerateResult, LlmProvider } from './llm.types.js';

/** Fallback when AI is disabled or no API key is configured. ERP keeps working. */
export class DisabledLlmProvider implements LlmProvider {
  readonly name = 'disabled';
  readonly available = false;

  async generate(_input: LlmGenerateInput): Promise<LlmGenerateResult> {
    return {
      content:
        'AI language model is not configured. Structured ERP lookups still work. Set AI_ENABLED=true and ANTHROPIC_API_KEY to enable drafting and free-form answers.',
      provider: this.name,
      model: 'none',
    };
  }
}
