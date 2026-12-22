import { normalizeText } from '../shared/text';
import type { Book, Status } from './books';

/** Filters in JavaScript: SQLite's LIKE does not ignore accents. */
export function filterBooks(books: Book[], query: string, status: Status | null): Book[] {
  const needle = normalizeText(query.trim());
  return books.filter(
    (book) =>
      (status === null || book.status === status) &&
      (needle === '' || normalizeText(`${book.title} ${book.author}`).includes(needle)),
  );
}
