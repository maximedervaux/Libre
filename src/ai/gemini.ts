import { isRecord } from '../shared/guards';
import { type FetchFn, fetchJson } from './fetchJson';
import type { AiError, AiResult } from './providers';

// The key goes in a header, never in the address: addresses end up in logs.
const MODELS_URL = 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000';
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
