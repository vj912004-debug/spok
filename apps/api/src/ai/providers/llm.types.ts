export type LlmMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

export type LlmGenerateInput = {
  messages: LlmMessage[];
  temperature?: number;
  maxTokens?: number;
};

export type LlmGenerateResult = {
  content: string;
  provider: string;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
};

export interface LlmProvider {
  readonly name: string;
  readonly available: boolean;
  generate(input: LlmGenerateInput): Promise<LlmGenerateResult>;
}

export const LLM_PROVIDER = Symbol('LLM_PROVIDER');
