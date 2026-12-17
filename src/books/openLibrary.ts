import { guessGenre } from '../genres/guessGenre';
import { isRecord } from '../shared/guards';

export type Lookup =
  | { status: 'found'; title: string; author: string; genre: string | null }
  | { status: 'notFound' }
  | { status: 'unavailable' };

const TIMEOUT_MS = 10_000;

export function coverUrl(isbn: string): string {
  return `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`;
}

function namesOf(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const items: unknown[] = value;
  const names: string[] = [];
  for (const item of items) {
    if (isRecord(item) && typeof item.name === 'string') names.push(item.name);
  }
  return names;
}

function parseLookup(body: unknown, isbn: string): Lookup {
  const entry = isRecord(body) ? body[`ISBN:${isbn}`] : undefined;
  if (!isRecord(entry) || typeof entry.title !== 'string' || entry.title === '') {
    return { status: 'notFound' };
  }
  return {
    status: 'found',
    title: entry.title,
    author: namesOf(entry.authors).join(', '),
    genre: guessGenre(namesOf(entry.subjects)),
  };
}

/** Never rejects: offline, server error and timeout all become "unavailable". */
export async function lookupIsbn(isbn: string): Promise<Lookup> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(
      `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`,
      { signal: controller.signal },
    );
    if (!response.ok) return { status: 'unavailable' };
    const body: unknown = await response.json();
    return parseLookup(body, isbn);
  } catch {
    return { status: 'unavailable' };
  } finally {
    clearTimeout(timer);
  }
}
