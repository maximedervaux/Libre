// The CommonJS build: Metro runs the ESM one in an order where its circular imports break
// (« Cannot read property 'BetaToolRunner' of undefined »).
import Anthropic from '@anthropic-ai/sdk/index.js';
import type {
  BetaJSONOutputFormat,
  BetaMessage,
  MessageCreateParamsNonStreaming,
} from '@anthropic-ai/sdk/resources/beta/messages/messages';
import { AI_TIMEOUT_MS, type AiError, type AiResult } from './providers';
import { ASK_TIMEOUT_MS, parseJsonText, type Prompt, SUGGESTIONS_SCHEMA } from './schema';

/** The part of the SDK client this app uses; tests hand in a fake. */
export type AnthropicClient = {
  models: { list: (params: { limit: number }) => AsyncIterable<{ id: string }> };
};

/** The part of the SDK client a recommendation uses; tests hand in a fake. */
export type AnthropicAsker = {
  beta: {
    messages: {
      create: (
        params: MessageCreateParamsNonStreaming,
        options: { timeout: number; signal?: AbortSignal },
      ) => Promise<Pick<BetaMessage, 'stop_reason' | 'content'>>;
    };
  };
};

export function anthropicClient(key: string): AnthropicClient & AnthropicAsker {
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
  // Before its parent class, APIConnectionError.
  if (error instanceof Anthropic.APIConnectionTimeoutError) return 'tooSlow';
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

// The models that take Anthropic's own fallback when they decline (beta, server-side).
const WITH_FALLBACKS = ['claude-opus-5', 'claude-sonnet-5-5', 'claude-fable-5'];

export function acceptsFallbacks(model: string): boolean {
  return WITH_FALLBACKS.some((prefix) => model.startsWith(prefix));
}

// The models that take `output_config.effort`; the others refuse the request.
const WITH_EFFORT = [
  'claude-opus-5', 'claude-sonnet-5', 'claude-haiku-5', 'claude-fable-5',
  'claude-opus-4-8', 'claude-opus-4-7', 'claude-opus-4-6', 'claude-sonnet-4-6',
];

export function acceptsEffort(model: string): boolean {
  return WITH_EFFORT.some((prefix) => model.startsWith(prefix));
}

export function anthropicParams(model: string, prompt: Prompt): MessageCreateParamsNonStreaming {
  const format: BetaJSONOutputFormat = { type: 'json_schema', schema: SUGGESTIONS_SCHEMA };
  return {
    model,
    max_tokens: 16000,
    system: prompt.system,
    messages: [{ role: 'user', content: prompt.user }],
    output_config: acceptsEffort(model) ? { effort: 'low', format } : { format },
    ...(acceptsFallbacks(model)
      ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }
      : {}),
  };
}

/** The stop reason first: a refusal or a cut answer has no JSON to read. */
export function readAnthropicAnswer(
  message: Pick<BetaMessage, 'stop_reason' | 'content'>,
): AiResult<unknown> {
  if (message.stop_reason === 'refusal') return { ok: false, error: 'refused' };
  if (message.stop_reason !== 'end_turn') return { ok: false, error: 'unreadable' };
  const text = message.content.map((block) => (block.type === 'text' ? block.text : '')).join('');
  return text === '' ? { ok: false, error: 'unreadable' } : parseJsonText(text);
}

export async function askAnthropic(
  key: string,
  model: string,
  prompt: Prompt,
  { makeClient = anthropicClient, signal }: { makeClient?: (key: string) => AnthropicAsker; signal?: AbortSignal } = {},
): Promise<AiResult<unknown>> {
  try {
    const options = { timeout: ASK_TIMEOUT_MS, ...(signal ? { signal } : {}) };
    const message = await makeClient(key).beta.messages.create(anthropicParams(model, prompt), options);
    return readAnthropicAnswer(message);
  } catch (error) {
    return { ok: false, error: anthropicError(error) };
  }
}
