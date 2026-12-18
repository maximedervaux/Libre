import type { Db } from '../shared/db';
import { isRecord } from '../shared/guards';
import { normalizeText } from '../shared/text';
import { type AnthropicAsker, askAnthropic } from './anthropic';
import type { FetchFn } from './fetchJson';
import { askGemini } from './gemini';
import { readKey, type Vault } from './keyStore';
import { askOpenAi } from './openai';
import { buildPrompt, libraryDigest } from './prompt';
import type { AiResult, ProviderId } from './providers';
import type { Prompt } from './schema';

export type Suggestion = { title: string; author: string; why: string };

/** A book named by its title and author. */
type BookRef = { title: string; author: string };

/** Below this, there is not enough to know the person's taste. */
export const MIN_BOOKS = 3;
const MAX_SUGGESTIONS = 5;
// A card stays a card, whatever the AI writes.
const MAX_NAME = 200;
const MAX_WHY = 300;

/** Tests hand in their own network and vault. */
export type AskDeps = {
  fetchFn?: FetchFn;
  anthropic?: (key: string) => AnthropicAsker;
  vault?: Vault;
  signal?: AbortSignal;
};

function same(text: string): string {
  return normalizeText(text).replace(/\s+/g, ' ').trim();
}

/** Trimmed and at most `max` characters, a cut one ending with « … »; null when empty. */
function field(item: Record<string, unknown>, name: string, max: number): string | null {
  const value = item[name];
  if (typeof value !== 'string') return null;
  const text = value.replace(/\s+/g, ' ').trim();
  if (text === '') return null;
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

/**
 * Up to five valid suggestions, none already in `known` (same title and author, without accents
 * nor case; a book of `known` without an author matches by title) nor twice.
 */
export function parseSuggestions(raw: unknown, known: BookRef[]): Suggestion[] {
  if (!isRecord(raw) || !Array.isArray(raw.suggestions)) return [];
  const items: unknown[] = raw.suggestions;
  const seen = known.map((book) => ({ title: same(book.title), author: same(book.author) }));
  const kept: Suggestion[] = [];
  for (const item of items) {
    if (kept.length === MAX_SUGGESTIONS) break;
    if (!isRecord(item)) continue;
    const title = field(item, 'title', MAX_NAME);
    const author = field(item, 'author', MAX_NAME);
    const why = field(item, 'why', MAX_WHY);
    if (title === null || author === null || why === null) continue;
    const key = { title: same(title), author: same(author) };
    const present = seen.some(
      (book) => book.title === key.title && (book.author === '' || book.author === key.author),
    );
    if (present) continue;
    seen.push(key);
    kept.push({ title, author, why });
  }
  return kept;
}

function ask(
  provider: ProviderId, key: string, model: string, prompt: Prompt, deps: AskDeps,
): Promise<AiResult<unknown>> {
  const { fetchFn, anthropic, signal } = deps;
  switch (provider) {
    case 'anthropic':
      return askAnthropic(key, model, prompt, { makeClient: anthropic, signal });
    case 'gemini':
      return askGemini(key, model, prompt, { fetchFn, signal });
    case 'openai':
      return askOpenAi(key, model, prompt, { fetchFn, signal });
  }
}

/**
 * « Que lire ensuite ? » : asks the chosen provider, on the person's explicit request only.
 * `exclude`: what was already proposed during this visit, not to be proposed again.
 */
export async function recommend(
  db: Db, exclude: BookRef[], deps: AskDeps = {},
): Promise<AiResult<Suggestion[]>> {
  const stored = await readKey(db, deps.vault);
  // The screen offers nothing without them: only a key removed meanwhile ends here.
  if (stored === null || stored.model === null) return { ok: false, error: 'badKey' };
  const digest = await libraryDigest(db);
  const named = exclude.map((book) => `${book.title} — ${book.author}`);
  const answer = await ask(stored.provider, stored.key, stored.model, buildPrompt(digest, named), deps);
  if (!answer.ok) return answer;
  // Every book owned, not only the 200 sent: an older one must not come back as an idea.
  const owned = await db.getAllAsync<BookRef>('SELECT title, author FROM books');
  const suggestions = parseSuggestions(answer.value, [...owned, ...exclude]);
  return suggestions.length > 0 ? { ok: true, value: suggestions } : { ok: false, error: 'unreadable' };
}

/** The home card and the screen's button: a key with its model, and enough books. */
export async function canRecommend(db: Db, vault?: Vault): Promise<{ key: boolean; books: boolean }> {
  const [stored, row] = await Promise.all([
    readKey(db, vault).catch(() => null),
    db.getFirstAsync<{ count: number }>('SELECT COUNT(*) AS count FROM books'),
  ]);
  return { key: stored !== null && stored.model !== null, books: (row?.count ?? 0) >= MIN_BOOKS };
}
