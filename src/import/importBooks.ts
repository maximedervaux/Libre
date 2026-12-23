import type { Db } from '../shared/db';
import { isbnOf } from '../books/books';
import { inTransaction } from '../shared/transaction';
import { bookKey } from './identity';
import type { ImportedBook } from './library';

/**
 * The books of the file that are not in the library yet. The same title and author is the same
 * book only when one of the two has no ISBN: otherwise they are two editions.
 */
export async function newBooks(db: Db, books: ImportedBook[]): Promise<ImportedBook[]> {
  const present = await db.getAllAsync<{ id: string; title: string; author: string }>(
    'SELECT id, title, author FROM books',
  );
  const ids = new Set(present.map(({ id }) => id));
  const keys = new Set<string>();
  const keysWithoutIsbn = new Set<string>();
  for (const { id, title, author } of present) {
    const key = bookKey(title, author);
    keys.add(key);
    if (isbnOf(id) === null) keysWithoutIsbn.add(key);
  }
  return books.filter(
    ({ id, key, hasIsbn }) => !ids.has(id) && !(hasIsbn ? keysWithoutIsbn : keys).has(key),
  );
}

/** Adds what is missing, or nothing at all if it rejects. Never changes a book already there. */
export async function importBooks(db: Db, books: ImportedBook[]): Promise<number> {
  let added = 0;
  await inTransaction(db, async () => {
    // Read again here: the library may have changed since the preview.
    const missing = await newBooks(db, books);
    added = missing.length;
    const data = JSON.stringify(missing);
    await db.runAsync(
      `INSERT INTO books (id, title, author, genre, status, addedAt, finishedAt, pages)
       SELECT value ->> 'id', value ->> 'title', value ->> 'author', value ->> 'genre',
         value ->> 'status', value ->> 'addedAt', value ->> 'finishedAt', value ->> 'pages'
       FROM json_each(?) ORDER BY key`,
      data,
    );
    // Dated by the reading, not by the import: they must not fill the recent activity.
    await db.runAsync(
      `INSERT INTO notes (bookId, text, createdAt, updatedAt)
       SELECT book.value ->> 'id', note.value, at, at
       FROM (SELECT key, value, COALESCE(value ->> 'finishedAt', value ->> 'addedAt') AS at
             FROM json_each(?)) AS book, json_each(book.value, '$.notes') AS note
       ORDER BY book.key, note.key`,
      data,
    );
  });
  return added;
}
