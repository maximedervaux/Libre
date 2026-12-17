import type { Db } from '../shared/db';
import { normalizeText } from '../shared/text';
import { DEFAULT_GENRES } from './guessGenre';

/** Default genres in their order, then the genres created by the user, alphabetically. */
export async function listGenres(db: Db): Promise<string[]> {
  const rows = await db.getAllAsync<{ genre: string }>(
    'SELECT DISTINCT genre FROM books WHERE genre IS NOT NULL',
  );
  const genres: string[] = [...DEFAULT_GENRES];
  const known = new Set(genres.map(normalizeText));
  const created: string[] = [];
  for (const { genre } of rows) {
    if (known.has(normalizeText(genre))) continue;
    known.add(normalizeText(genre));
    created.push(genre);
  }
  return genres.concat(created.sort((a, b) => a.localeCompare(b, 'fr')));
}

/** Matches an existing genre ignoring case and accents, else keeps the typed name. */
export function resolveGenre(name: string, existing: string[]): string | null {
  const typed = name.trim();
  if (typed === '') return null;
  const key = normalizeText(typed);
  return existing.find((genre) => normalizeText(genre) === key) ?? typed;
}
