import type { Db } from '../shared/db';
import { parsePages } from './bookValues';
import { normalizeIsbn } from './isbn';

export type Status = 'toRead' | 'reading' | 'finished' | 'abandoned';

export type Book = {
  id: string;
  title: string;
  author: string;
  genre: string | null;
  status: Status;
  cover: string | null;
  addedAt: string;
  finishedAt: string | null;
  overallRank: number | null;
  genreRank: number | null;
  rankedAt: string | null;
  pages: number | null;
  /** Where the reader is, and when that last changed: both null, or neither. */
  currentPage: number | null;
  pageAt: string | null;
};

/** `pages` as typed. Not given, a new book has none and an existing one keeps its own. */
type BookInput = { title: string; author: string; genre: string | null; pages?: string };

const LOCAL_PREFIX = 'local-';

function clean(input: BookInput) {
  const title = input.title.trim();
  if (title === '') throw new Error('Le titre est obligatoire.');
  return { title, author: input.author.trim(), genre: input.genre?.trim() || null, pages: parsePages(input.pages ?? '') };
}

function newLocalId(now: Date): string {
  return `${LOCAL_PREFIX}${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** For an id coming from a file: one that the app could have given. */
export function isBookId(value: string): boolean {
  return normalizeIsbn(value) === value || /^local-[0-9a-z]+-[0-9a-z]{0,6}$/.test(value);
}

/** The ISBN-13 is the id when there is one; older books get a local id. */
export function isbnOf(id: string): string | null {
  return id.startsWith(LOCAL_PREFIX) ? null : id;
}

export async function addBook(
  db: Db,
  input: BookInput & { isbn: string },
  now: Date,
): Promise<{ id: string; existing: boolean }> {
  const { title, author, genre, pages } = clean(input);
  let id = newLocalId(now);
  if (input.isbn.trim() !== '') {
    const isbn = normalizeIsbn(input.isbn);
    if (isbn === null) throw new Error('Cet ISBN n’est pas valide.');
    id = isbn;
  }
  const result = await db.runAsync(
    "INSERT OR IGNORE INTO books (id, title, author, genre, pages, status, addedAt) VALUES (?, ?, ?, ?, ?, 'toRead', ?)",
    id, title, author, genre, pages, now.toISOString(),
  );
  return { id, existing: result.changes === 0 };
}

export async function updateBook(db: Db, id: string, input: BookInput): Promise<void> {
  const { title, author, genre, pages } = clean(input);
  // A new genre invalidates the position inside the old one, and the date if it was the only one.
  await db.runAsync(
    `UPDATE books SET title = ?, author = ?, pages = CASE WHEN ? THEN ? ELSE pages END,
       rankedAt = CASE WHEN genre IS ? OR overallRank IS NOT NULL THEN rankedAt ELSE NULL END,
       genreRank = CASE WHEN genre IS ? THEN genreRank ELSE NULL END, genre = ? WHERE id = ?`,
    title, author, input.pages === undefined ? 0 : 1, pages, genre, genre, genre, id,
  );
}

/** Setting the status the book already has changes nothing. Tells whether it changed. */
export async function setStatus(db: Db, id: string, status: Status, now: Date): Promise<boolean> {
  if (status === 'finished') {
    const finished = await db.runAsync(
      "UPDATE books SET status = 'finished', finishedAt = ? WHERE id = ? AND status != 'finished'",
      now.toISOString(), id,
    );
    return finished.changes > 0;
  }
  // Leaving "finished" drops the finish date and every ranking.
  const { changes } = await db.runAsync(
    'UPDATE books SET status = ?, finishedAt = NULL, overallRank = NULL, genreRank = NULL, rankedAt = NULL WHERE id = ? AND status != ?',
    status, id, status,
  );
  return changes > 0;
}

/** Readings, notes and timer follow through ON DELETE CASCADE. */
export async function deleteBook(db: Db, id: string): Promise<void> {
  await db.runAsync('DELETE FROM books WHERE id = ?', id);
}

export function getBook(db: Db, id: string): Promise<Book | null> {
  return db.getFirstAsync<Book>('SELECT * FROM books WHERE id = ?', id);
}

/** Undefined when the book no longer exists. */
export async function savedCover(db: Db, id: string): Promise<string | null | undefined> {
  const row = await db.getFirstAsync<{ cover: string | null }>('SELECT cover FROM books WHERE id = ?', id);
  return row?.cover;
}

/** Without loading them: the home screen only needs to know if the library is empty. */
export async function hasBooks(db: Db): Promise<boolean> {
  const row = await db.getFirstAsync<{ found: number }>('SELECT EXISTS (SELECT 1 FROM books) AS found');
  return row?.found === 1;
}

export function listBooks(db: Db): Promise<Book[]> {
  return db.getAllAsync<Book>('SELECT * FROM books ORDER BY addedAt DESC, rowid DESC');
}
