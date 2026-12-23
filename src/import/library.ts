import type { Status } from '../books/books';
import { bookKey, importedId } from './identity';
import type { Entry } from './sources';

export type ImportedBook = Omit<Entry, 'isbn' | 'addedAt'> & {
  id: string;
  /** Title and author, to find the same book under another id. */
  key: string;
  hasIsbn: boolean;
  addedAt: string;
};

const PROGRESS: Record<Status, number> = { toRead: 0, abandoned: 1, reading: 2, finished: 3 };

/** The first line wins, completed by the other one: the furthest status, the last end. */
function join(book: ImportedBook, other: ImportedBook): ImportedBook {
  const dates = [book.finishedAt, other.finishedAt].filter((date) => date !== null).sort();
  return {
    ...book,
    status: PROGRESS[other.status] > PROGRESS[book.status] ? other.status : book.status,
    addedAt: other.addedAt < book.addedAt ? other.addedAt : book.addedAt,
    finishedAt: dates.at(-1) ?? null,
    pages: book.pages ?? other.pages,
    genre: book.genre ?? other.genre,
    notes: [...new Set([...book.notes, ...other.notes])],
  };
}

function toBook(entry: Entry, now: Date): ImportedBook {
  const { isbn, title, author, status, addedAt, finishedAt, pages, genre, notes } = entry;
  return {
    id: isbn ?? importedId(title, author),
    key: bookKey(title, author),
    hasIsbn: isbn !== null,
    title, author, status, pages, genre, notes,
    addedAt: addedAt ?? now.toISOString(),
    finishedAt: status === 'finished' ? finishedAt : null,
  };
}

/**
 * One book for each id. A line without ISBN joins the first book of the same title and author; two
 * different ISBNs stay two books, like two editions or two volumes.
 */
export function gatherBooks(entries: Entry[], now: Date): ImportedBook[] {
  const books = new Map<string, ImportedBook>();
  const add = (id: string, book: ImportedBook) => {
    const known = books.get(id);
    books.set(id, known ? join(known, book) : book);
  };
  const all = entries.map((entry) => toBook(entry, now));
  const withIsbn = new Map<string, string>();
  for (const { hasIsbn, key, id } of all) if (hasIsbn && !withIsbn.has(key)) withIsbn.set(key, id);
  // Those with an ISBN first, for their id and their title; then back in the order of the file.
  for (const book of all) if (book.hasIsbn) add(book.id, book);
  for (const book of all) if (!book.hasIsbn) add(withIsbn.get(book.key) ?? book.id, book);
  const order = new Map<string, number>();
  all.forEach(({ id }, index) => order.set(id, order.get(id) ?? index));
  return [...books.values()].sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}
