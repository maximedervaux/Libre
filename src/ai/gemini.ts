import { isRecord } from '../shared/guards';
import { type FetchFn, fetchJson, type PostOptions, postJson } from './fetchJson';
import type { AiError, AiResult } from './providers';
import { ASK_TIMEOUT_MS, parseJsonText, type Prompt, SUGGESTIONS_SCHEMA } from './schema';

// The key goes in a header, never in the address: addresses end up in logs.
const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const MODELS_URL = `${BASE_URL}?pageSize=1000`;
// Models that do not write text in answer to text.
const NOT_FOR_TEXT = ['embedding', 'image', 'tts', 'live', 'audio'];

/** The text models in the order Google lists them; null when the answer is not a list of models. */
export function readGeminiModels(body: unknown): string[] | null {
  if (!isRecord(body) || !Array.isArray(body.models)) return null;
  const items: unknown[] = body.models;
  const ids: string[] = [];
  for (const item of items) {
    if (!isRecord(item) || typeof item.name !== 'string') return null;
    const methods: unknown = item.supportedGenerationMethods;
    if (!Array.isArray(methods) || !methods.includes('generateContent')) continue;
    const id = item.name.replace(/^models\//, '');
    if (!id.includes('gemini') || NOT_FOR_TEXT.some((word) => id.includes(word))) continue;
    ids.push(id);
  }
  return ids;
}

/** Google answers 400, not 401, to a wrong key: its error says API_KEY_INVALID. */
export function readGeminiError(body: unknown): AiError | null {
  if (!isRecord(body) || !isRecord(body.error) || !Array.isArray(body.error.details)) return null;
  const details: unknown[] = body.error.details;
  const invalid = details.some((detail) => isRecord(detail) && detail.reason === 'API_KEY_INVALID');
  return invalid ? 'badKey' : null;
}

export async function listGeminiModels(key: string, fetchFn?: FetchFn): Promise<AiResult<string[]>> {
  const answer = await fetchJson(MODELS_URL, { 'x-goog-api-key': key }, fetchFn, readGeminiError);
  if (!answer.ok) return answer;
  const ids = readGeminiModels(answer.value);
  return ids ? { ok: true, value: ids } : { ok: false, error: 'unreadable' };
}

// Why Google stops a candidate when its safety rules, not the length, ended it.
const BLOCKED = ['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST', 'SPII', 'RECITATION'];

/** The JSON written in the first candidate; a blocked prompt or candidate is refused. */
export function readGeminiAnswer(body: unknown): AiResult<unknown> {
  if (!isRecord(body)) return { ok: false, error: 'unreadable' };
  if (isRecord(body.promptFeedback) && typeof body.promptFeedback.blockReason === 'string') {
    return { ok: false, error: 'refused' };
  }
  const candidates: unknown = body.candidates;
  const first: unknown = Array.isArray(candidates) ? candidates[0] : undefined;
  if (!isRecord(first)) return { ok: false, error: 'unreadable' };
  if (typeof first.finishReason === 'string' && BLOCKED.includes(first.finishReason)) {
    return { ok: false, error: 'refused' };
  }
  if (first.finishReason === 'MAX_TOKENS') return { ok: false, error: 'unreadable' };
  const parts: unknown = isRecord(first.content) ? first.content.parts : undefined;
  if (!Array.isArray(parts)) return { ok: false, error: 'unreadable' };
  const items: unknown[] = parts;
  // A thinking model may put its thoughts first: they are not the answer.
  const text = items
    .map((part) => (isRecord(part) && part.thought !== true && typeof part.text === 'string' ? part.text : ''))
    .join('');
  return text === '' ? { ok: false, error: 'unreadable' } : parseJsonText(text);
}

export async function askGemini(
  key: string, model: string, prompt: Prompt, options: PostOptions = {},
): Promise<AiResult<unknown>> {
  const body = {
    systemInstruction: { parts: [{ text: prompt.system }] },
    contents: [{ role: 'user', parts: [{ text: prompt.user }] }],
    generationConfig: { responseMimeType: 'application/json', responseJsonSchema: SUGGESTIONS_SCHEMA },
  };
  const url = `${BASE_URL}/${encodeURIComponent(model)}:generateContent`;
  const headers = { 'x-goog-api-key': key };
  const answer = await postJson(url, headers, body, ASK_TIMEOUT_MS, { readError: readGeminiError, ...options });
  return answer.ok ? readGeminiAnswer(answer.value) : answer;
}
