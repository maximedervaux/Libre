import { MAX_PAGE } from '../notes/notes';
import type { Lookup } from './openLibrary';

/** As typed: `pages` is a text, empty when unknown. */
export type BookValues = {
  title: string;
  author: string;
  genre: string | null;
  pages: string;
  isbn: string;
};

export function isPageCount(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= 1 && Number(value) <= MAX_PAGE;
}

/** Null when left empty. Throws a message for the reader when it is not a number of pages. */
export function parsePages(typed: string): number | null {
  const text = typed.trim();
  if (text === '') return null;
  const pages = /^\d+$/.test(text) ? Number(text) : null;
  if (!isPageCount(pages)) throw new Error('Ce nombre de pages n’est pas valide.');
  return pages;
}

/**
 * What the form starts from. `lookup` is null while the search is running. `otherPages` comes
 * from the record of the BnF: used only when the book was found without its number of pages.
 */
export function prefill(
  isbn: string,
  lookup: Lookup | null,
  otherPages: number | null = null,
): BookValues {
  if (lookup?.status !== 'found') return { title: '', author: '', genre: null, pages: '', isbn };
  const { title, author, genre, pages } = lookup;
  return { title, author, genre, pages: String(pages ?? otherPages ?? ''), isbn };
}

/** A field the user has touched, even to empty it, wins over an answer that comes later. */
export function withEdits(initial: BookValues, edits: Partial<BookValues>): BookValues {
  return { ...initial, ...edits };
}
