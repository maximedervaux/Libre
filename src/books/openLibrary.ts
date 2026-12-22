import { guessGenre } from '../genres/guessGenre';
import { isRecord } from '../shared/guards';
import { request } from '../shared/request';
import { isPageCount } from './bookValues';

export type Lookup =
  | { status: 'found'; title: string; author: string; genre: string | null; pages: number | null }
  | { status: 'notFound' }
  | { status: 'unavailable' };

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
  if (!isRecord(body)) return { status: 'unavailable' };
  const entry = body[`ISBN:${isbn}`];
  if (!isRecord(entry) || typeof entry.title !== 'string' || entry.title === '') {
    return { status: 'notFound' };
  }
  return {
    status: 'found',
    title: entry.title,
    author: namesOf(entry.authors).join(', '),
    genre: guessGenre(namesOf(entry.subjects)),
    pages: isPageCount(entry.number_of_pages) ? entry.number_of_pages : null,
  };
}

/** Never rejects: offline, server error and timeout all become "unavailable". */
export async function lookupIsbn(isbn: string): Promise<Lookup> {
  const url = `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`;
  const found = await request(url, async (response) => {
    const body: unknown = await response.json();
    return parseLookup(body, isbn);
  });
  return found ?? { status: 'unavailable' };
}
