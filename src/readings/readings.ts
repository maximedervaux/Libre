import type { Db } from '../shared/db';
import { inTransaction } from '../shared/transaction';

export type Reading = {
  id: number;
  bookId: string;
  /** Local day, YYYY-MM-DD. */
  date: string;
  minutes: number;
  createdAt: string;
};

/** Opens no transaction, for callers that already have one: SQLite does not nest them. */
export async function insertReading(
  db: Db,
  bookId: string,
  date: string,
  minutes: number,
  now: Date,
): Promise<void> {
  await db.runAsync(
    'INSERT INTO readings (bookId, date, minutes, createdAt) VALUES (?, ?, ?, ?)',
    bookId, date, minutes, now.toISOString(),
  );
  await db.runAsync(
    "UPDATE books SET status = 'reading' WHERE id = ? AND status IN ('toRead', 'abandoned')", bookId,
  );
}

export async function addReading(
  db: Db,
  bookId: string,
  date: string,
  minutes: number,
  now: Date,
): Promise<void> {
  await inTransaction(db, () => insertReading(db, bookId, date, minutes, now));
}

export function listReadings(db: Db, bookId: string): Promise<Reading[]> {
  return db.getAllAsync<Reading>(
    'SELECT * FROM readings WHERE bookId = ? ORDER BY date DESC, id DESC', bookId,
  );
}

export async function deleteReading(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM readings WHERE id = ?', id);
}
