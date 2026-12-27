import type { Book } from '../books/books';
import { progressOf, type ReadingProgress } from '../notes/progress';
import { formatMinutes } from '../shared/dates';
import type { Db } from '../shared/db';

export type Activity = {
  kind: 'added' | 'reading' | 'note' | 'finished' | 'ranked';
  bookId: string;
  title: string;
  /** When it was done in the app, also for a reading of a past day. */
  at: string;
  /** For a reading only. */
  minutes: number | null;
};

/** The last ten actions. At the same instant, `step` puts the most advanced one first. */
export function listActivity(db: Db): Promise<Activity[]> {
  return db.getAllAsync<Activity>(
    `SELECT kind, bookId, title, at, minutes FROM (
       SELECT 1 AS step, 'added' AS kind, rowid AS row, id AS bookId, title, addedAt AS at, NULL AS minutes
         FROM books
       UNION ALL
       SELECT 2, 'note', notes.id, bookId, title, createdAt, NULL
         FROM notes JOIN books ON books.id = bookId
       UNION ALL
       SELECT 3, 'reading', readings.id, bookId, title, createdAt, minutes
         FROM readings JOIN books ON books.id = bookId
       UNION ALL
       SELECT 4, 'finished', rowid, id, title, finishedAt, NULL
         FROM books WHERE finishedAt IS NOT NULL
       UNION ALL
       SELECT 5, 'ranked', rowid, id, title, rankedAt, NULL
         FROM books
         WHERE rankedAt IS NOT NULL AND (overallRank IS NOT NULL OR genreRank IS NOT NULL)
     ) ORDER BY at DESC, step DESC, row DESC LIMIT 10`,
  );
}

export function activityLabel({ kind, minutes }: Activity): string {
  switch (kind) {
    case 'added': return 'Ajouté';
    case 'reading': return `${formatMinutes(minutes ?? 0)} de lecture`;
    case 'note': return 'Note';
    case 'finished': return 'Terminé';
    case 'ranked': return 'Classé';
  }
}

export type CurrentBook = {
  book: Book;
  /** Null without a page. */
  progress: ReadingProgress | null;
};

/** Books being read, the last one read, annotated or whose page changed first. */
export async function listCurrentBooks(db: Db): Promise<CurrentBook[]> {
  const books = await db.getAllAsync<Book>(
    `SELECT books.* FROM books LEFT JOIN (
       SELECT bookId, MAX(at) AS at FROM (
         SELECT bookId, createdAt AS at FROM readings
         UNION ALL SELECT bookId, createdAt FROM notes
         UNION ALL SELECT id, pageAt FROM books
       ) GROUP BY bookId
     ) AS last ON last.bookId = books.id
     WHERE status = 'reading' ORDER BY COALESCE(last.at, addedAt) DESC, books.rowid DESC`,
  );
  return books.map((book) => ({ book, progress: progressOf(book) }));
}
