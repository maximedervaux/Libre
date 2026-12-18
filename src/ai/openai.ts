import { isRecord } from '../shared/guards';
import { type FetchFn, fetchJson } from './fetchJson';
import type { AiResult } from './providers';

const MODELS_URL = 'https://api.openai.com/v1/models';
// Models that do not write text in answer to text, or not through the Responses API (instruct).
const NOT_FOR_TEXT = ['audio', 'realtime', 'transcribe', 'tts', 'image', 'search', 'instruct'];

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
