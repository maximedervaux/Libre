import type { Lookup } from './openLibrary';

export type BookValues = { title: string; author: string; genre: string | null; isbn: string };

/** What the form starts from. `lookup` is null while the search is running. */
export function prefill(isbn: string, lookup: Lookup | null): BookValues {
  if (lookup?.status !== 'found') return { title: '', author: '', genre: null, isbn };
  return { title: lookup.title, author: lookup.author, genre: lookup.genre, isbn };
}

/** A field the user has touched, even to empty it, wins over an answer that comes later. */
export function withEdits(initial: BookValues, edits: Partial<BookValues>): BookValues {
  return { ...initial, ...edits };
}
