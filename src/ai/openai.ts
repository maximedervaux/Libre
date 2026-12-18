import { isRecord } from '../shared/guards';
import { type FetchFn, fetchJson, type PostOptions, postJson } from './fetchJson';
import type { AiResult } from './providers';
import { ASK_TIMEOUT_MS, parseJsonText, type Prompt, SUGGESTIONS_SCHEMA } from './schema';

const MODELS_URL = 'https://api.openai.com/v1/models';
const RESPONSES_URL = 'https://api.openai.com/v1/responses';
// Models that do not write text in answer to text, or not through the Responses API (instruct).
const NOT_FOR_TEXT = ['audio', 'realtime', 'transcribe', 'tts', 'image', 'search', 'instruct'];
// Listed for the person to pick, never taken by default: too dear, too slow, or too small.
const NOT_BY_DEFAULT = ['pro', 'codex', 'deep-research', 'chat-latest', 'nano', 'mini'];

/** The newest plain `gpt-*` model, from a list newest first; else the newest of all. */
export function defaultOpenAiModel(ids: string[]): string | null {
  const plain = ids.find((id) => id.startsWith('gpt-') && !NOT_BY_DEFAULT.some((word) => id.includes(word)));
  return plain ?? ids[0] ?? null;
}

/** The chat models, newest first; null when the answer is not a list of models. */
export function readOpenAiModels(body: unknown): string[] | null {
  if (!isRecord(body) || !Array.isArray(body.data)) return null;
  const items: unknown[] = body.data;
  const models: { id: string; created: number }[] = [];
  for (const item of items) {
    if (!isRecord(item) || typeof item.id !== 'string') return null;
    const { id, created } = item;
    if (!id.startsWith('gpt-') || NOT_FOR_TEXT.some((word) => id.includes(word))) continue;
    // Without a date, it cannot be placed among the newest: left out.
    if (typeof created !== 'number' || !Number.isFinite(created)) continue;
    models.push({ id, created });
  }
  return models.sort((a, b) => b.created - a.created).map(({ id }) => id);
}

export async function listOpenAiModels(key: string, fetchFn?: FetchFn): Promise<AiResult<string[]>> {
  const answer = await fetchJson(MODELS_URL, { Authorization: `Bearer ${key}` }, fetchFn);
  if (!answer.ok) return answer;
  const ids = readOpenAiModels(answer.value);
  return ids ? { ok: true, value: ids } : { ok: false, error: 'unreadable' };
}

/**
 * The JSON written in a Responses API answer: `output_text` when given, otherwise the
 * `output_text` items of its messages. A `refusal` item, or no text at all, is not an answer.
 */
export function readOpenAiAnswer(body: unknown): AiResult<unknown> {
  if (!isRecord(body)) return { ok: false, error: 'unreadable' };
  if (body.status === 'incomplete') return { ok: false, error: 'unreadable' };
  // `output_text` is a convenience the SDK adds; the REST answer has its text in `output[]`.
  if (typeof body.output_text === 'string') return parseJsonText(body.output_text);
  if (!Array.isArray(body.output)) return { ok: false, error: 'unreadable' };
  const outputs: unknown[] = body.output;
  let text = '';
  for (const output of outputs) {
    if (!isRecord(output) || !Array.isArray(output.content)) continue;
    const items: unknown[] = output.content;
    for (const item of items) {
      if (!isRecord(item)) continue;
      if (item.type === 'refusal') return { ok: false, error: 'refused' };
      if (item.type === 'output_text' && typeof item.text === 'string') text += item.text;
    }
  }
  return text === '' ? { ok: false, error: 'unreadable' } : parseJsonText(text);
}

export async function askOpenAi(
  key: string, model: string, prompt: Prompt, options?: PostOptions,
): Promise<AiResult<unknown>> {
  const body = {
    model,
    instructions: prompt.system,
    input: prompt.user,
    text: {
      format: { type: 'json_schema', name: 'suggestions', schema: SUGGESTIONS_SCHEMA, strict: true },
    },
    // Not kept on OpenAI's side for later reading (it is by default, for 30 days).
    store: false,
  };
  const headers = { Authorization: `Bearer ${key}` };
  const answer = await postJson(RESPONSES_URL, headers, body, ASK_TIMEOUT_MS, options);
  return answer.ok ? readOpenAiAnswer(answer.value) : answer;
}
