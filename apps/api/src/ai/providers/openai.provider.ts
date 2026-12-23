import type { LlmGenerateInput, LlmGenerateResult, LlmProvider } from './llm.types.js';

export type OpenAiToolCall = {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
};

export type OpenAiChatMessage =
  | { role: 'system' | 'user'; content: string }
  | { role: 'assistant'; content: string | null; tool_calls?: OpenAiToolCall[] }
  | { role: 'tool'; tool_call_id: string; content: string };

export type OpenAiToolDefinition = {
  type: 'function';
  function: { name: string; description: string; parameters: Record<string, unknown> };
};

export type OpenAiChatCompletionResponse = {
  id?: string;
  model?: string;
  choices?: Array<{
    index?: number;
    finish_reason?: string | null;
    message?: {
      role?: string;
      content?: string | null;
      reasoning_content?: string | null;
      tool_calls?: OpenAiToolCall[];
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
  error?: { message?: string; type?: string; code?: string | number };
};

const DEFAULT_OPENAI_BASE_URL = 'https://api.openai.com/v1';
const DEFAULT_OPENAI_MODEL = 'gpt-4o-mini';

export function openAiSettings() {
  const apiKey = (process.env.AI_API_KEY || process.env.OPENAI_API_KEY || '').trim();
  const baseUrl = (process.env.AI_BASE_URL || process.env.OPENAI_BASE_URL || DEFAULT_OPENAI_BASE_URL)
    .trim()
    .replace(/\/+$/, '');
  const model = (process.env.AI_MODEL || process.env.OPENAI_MODEL || DEFAULT_OPENAI_MODEL).trim();
  const enabled = (process.env.AI_ENABLED || '').toLowerCase() === 'true' && apiKey.length > 0;
  return { enabled, apiKey, baseUrl, model };
}

export async function openAiChatCompletion(params: {
  apiKey: string;
  baseUrl: string;
  model: string;
  messages: OpenAiChatMessage[];
  tools?: OpenAiToolDefinition[];
  temperature?: number;
  maxTokens?: number;
}): Promise<OpenAiChatCompletionResponse> {
  const body: Record<string, unknown> = {
    model: params.model,
    messages: params.messages,
  };
  if (params.tools?.length) {
    body.tools = params.tools;
    body.tool_choice = 'auto';
  }
  if (typeof params.temperature === 'number') body.temperature = params.temperature;
  if (typeof params.maxTokens === 'number') body.max_tokens = params.maxTokens;

  const res = await fetch(`${params.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.apiKey}`,
    },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  let parsed: OpenAiChatCompletionResponse = {};
  if (text) {
    try {
      parsed = JSON.parse(text) as OpenAiChatCompletionResponse;
    } catch {
      if (!res.ok) {
        throw new Error(`OpenAI API HTTP ${res.status}: ${text.slice(0, 200)}`);
      }
      throw new Error('OpenAI API returned non-JSON response');
    }
  }

  if (!res.ok) {
    const errMsg = parsed.error?.message || text.slice(0, 200) || `HTTP ${res.status}`;
    throw new Error(`OpenAI API HTTP ${res.status}: ${errMsg}`);
  }

  return parsed;
}

export class OpenAiLlmProvider implements LlmProvider {
  readonly name = 'openai';

  get available(): boolean {
    return openAiSettings().enabled;
  }

  async generate(input: LlmGenerateInput): Promise<LlmGenerateResult> {
    const s = openAiSettings();
    if (!s.enabled) throw new Error('OpenAI-compatible AI provider is not enabled');

    const res = await openAiChatCompletion({
      apiKey: s.apiKey,
      baseUrl: s.baseUrl,
      model: s.model,
      messages: input.messages.map((m) => ({ role: m.role, content: m.content })),
      temperature: input.temperature ?? 0.3,
      maxTokens: input.maxTokens ?? 1024,
    });

    const content = (res.choices?.[0]?.message?.content ?? '').trim();
    return {
      content,
      provider: this.name,
      model: res.model ?? s.model,
      inputTokens: res.usage?.prompt_tokens,
      outputTokens: res.usage?.completion_tokens,
    };
  }
}
