import type { Db } from '../shared/db';
import { inTransaction } from '../shared/transaction';
import type { Backup } from './createBackup';

/**
 * Replaces everything, or changes nothing if it rejects. The timer goes with the old books, and
 * the new ones have no cover yet. One statement per table: thousands of rows, few native calls.
 */
export async function restoreBackup(db: Db, backup: Backup): Promise<void> {
  // Without the photos, which are files (`writePhotos`): SQLite would get them three times.
  const books = JSON.stringify(backup.books.map((book) => ({ ...book, photo: undefined })));
  await inTransaction(db, async () => {
    await db.runAsync('DELETE FROM books'); // the rest follows through ON DELETE CASCADE
    await db.runAsync(
      `INSERT INTO books (id, title, author, genre, status, addedAt, finishedAt, overallRank, genreRank, rankedAt, pages, currentPage, pageAt)
       SELECT value ->> 'id', value ->> 'title', value ->> 'author', value ->> 'genre',
         value ->> 'status', value ->> 'addedAt', value ->> 'finishedAt',
         value ->> 'overallRank', value ->> 'genreRank', value ->> 'rankedAt', value ->> 'pages',
         value ->> 'currentPage', value ->> 'pageAt'
       FROM json_each(?) ORDER BY key`,
      books,
    );
    await db.runAsync(
      `INSERT INTO readings (bookId, date, minutes, createdAt)
       SELECT book.value ->> 'id', item.value ->> 'date', item.value ->> 'minutes', item.value ->> 'createdAt'
       FROM json_each(?) AS book, json_each(book.value, '$.readings') AS item
       ORDER BY book.key, item.key`,
      books,
    );
    await db.runAsync(
      `INSERT INTO notes (bookId, text, page, chapter, createdAt, updatedAt)
       SELECT book.value ->> 'id', item.value ->> 'text', item.value ->> 'page',
         item.value ->> 'chapter', item.value ->> 'createdAt', item.value ->> 'updatedAt'
       FROM json_each(?) AS book, json_each(book.value, '$.notes') AS item
       ORDER BY book.key, item.key`,
      books,
    );
  });
}
