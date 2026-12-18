import { type AnthropicClient, listAnthropicModels } from './anthropic';
import type { FetchFn } from './fetchJson';
import { listGeminiModels } from './gemini';
import { defaultOpenAiModel, listOpenAiModels } from './openai';
import type { AiResult, ProviderId } from './providers';

const PREFERRED_CLAUDE = 'claude-opus-5-5';

/**
 * The model chosen for the person, from a list already in the provider's order (newest first for
 * Anthropic and OpenAI); null when the list is empty.
 */
export function defaultModel(provider: ProviderId, ids: string[]): string | null {
  switch (provider) {
    case 'anthropic':
      if (ids.includes(PREFERRED_CLAUDE)) return PREFERRED_CLAUDE;
      return ids.find((id) => id.startsWith('claude-opus-')) ?? ids[0] ?? null;
    case 'gemini':
      return ids.find((id) => id.includes('pro')) ?? ids[0] ?? null;
    case 'openai':
      return defaultOpenAiModel(ids);
  }
}

/** Tests hand in their own network. */
export type Network = { fetchFn?: FetchFn; anthropic?: (key: string) => AnthropicClient };

/** Checks the key by asking for its models: a list means the key works. */
export function listModels(
  provider: ProviderId,
  key: string,
  { fetchFn, anthropic }: Network = {},
): Promise<AiResult<string[]>> {
  switch (provider) {
    case 'anthropic':
      return listAnthropicModels(key, anthropic);
    case 'gemini':
      return listGeminiModels(key, fetchFn);
    case 'openai':
      return listOpenAiModels(key, fetchFn);
  }
}
