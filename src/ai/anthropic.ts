// The CommonJS build: Metro runs the ESM one in an order where its circular imports break
// (« Cannot read property 'BetaToolRunner' of undefined »).
import Anthropic from '@anthropic-ai/sdk/index.js';
import { AI_TIMEOUT_MS, type AiError, type AiResult } from './providers';

/** The part of the SDK client this app uses; tests hand in a fake. */
export type AnthropicClient = {
  models: { list: (params: { limit: number }) => AsyncIterable<{ id: string }> };
};

export function anthropicClient(key: string): AnthropicClient {
  return new Anthropic({
    apiKey: key,
    // The SDK refuses to run outside a server, to protect a company's key from its visitors.
    // Here the key is the user's own, typed on their own phone, and goes only to Anthropic.
    dangerouslyAllowBrowser: true,
    timeout: AI_TIMEOUT_MS,
    // One try: the person is waiting in front of « Vérifier ».
    maxRetries: 0,
    // Nothing in the logs, where a request could show the key.
    logLevel: 'off',
  });
}

/** The SDK's typed errors, never their text. */
export function anthropicError(error: unknown): AiError {
  if (error instanceof Anthropic.AuthenticationError) return 'badKey';
  if (error instanceof Anthropic.PermissionDeniedError) return 'badKey';
  if (error instanceof Anthropic.RateLimitError) return 'quota';
  // A spending limit reached, or no credit left.
  if (error instanceof Anthropic.PaymentRequiredError) return 'quota';
  if (error instanceof Anthropic.APIConnectionError) return 'offline';
  return 'unreadable';
}

/** Newest first, as Anthropic lists them. */
export async function listAnthropicModels(
  key: string,
  makeClient: (key: string) => AnthropicClient = anthropicClient,
): Promise<AiResult<string[]>> {
  try {
    const ids: string[] = [];
    for await (const model of makeClient(key).models.list({ limit: 100 })) {
      if (typeof model.id !== 'string') return { ok: false, error: 'unreadable' };
      ids.push(model.id);
    }
    return { ok: true, value: ids };
  } catch (error) {
    return { ok: false, error: anthropicError(error) };
  }
}
