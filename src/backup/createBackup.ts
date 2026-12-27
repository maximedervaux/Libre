import type { Book } from '../books/books';
import type { Note } from '../notes/notes';
import type { Reading } from '../readings/readings';
import type { Db } from '../shared/db';
import { inTransaction } from '../shared/transaction';

type BackupReading = Pick<Reading, 'date' | 'minutes' | 'createdAt'>;
export type BackupNote = Pick<Note, 'text' | 'page' | 'chapter' | 'createdAt' | 'updatedAt'>;

export type Backup = {
  app: 'libre';
  version: 5;
  exportedAt: string;
  books: (Omit<Book, 'cover'> & { photo: string | null; readings: BackupReading[]; notes: BackupNote[] })[];
};

/** Everything but the covers (`addPhotos` adds the photos) and the timer, in the order it was added: an import keeps that order. */
export async function createBackup(db: Db, now: Date): Promise<Backup> {
  const backup: Backup = { app: 'libre', version: 5, exportedAt: now.toISOString(), books: [] };
  await inTransaction(db, async () => {
    // Books last: one deleted in the meantime must not be kept without its readings and notes.
    const notes = await db.getAllAsync<Note>('SELECT * FROM notes ORDER BY id');
    const readings = await db.getAllAsync<Reading>('SELECT * FROM readings ORDER BY id');
    const books = await db.getAllAsync<Omit<Book, 'cover'>>(
      `SELECT id, title, author, genre, status, addedAt, finishedAt, overallRank, genreRank, rankedAt, pages,
         currentPage, pageAt
       FROM books ORDER BY rowid`,
    );

    backup.books = books.map((book) => ({ ...book, photo: null, readings: [], notes: [] }));
    const byId = new Map(backup.books.map((book) => [book.id, book]));
    for (const { bookId, date, minutes, createdAt } of readings) {
      byId.get(bookId)?.readings.push({ date, minutes, createdAt });
    }
    for (const { bookId, text, page, chapter, createdAt, updatedAt } of notes) {
      byId.get(bookId)?.notes.push({ text, page, chapter, createdAt, updatedAt });
    }
  });
  return backup;
}
