import type { Db } from '../shared/db';
import { openEmptyDb } from './openTestDb';

/** The schema shipped with the v1 (commit ae14c9c): frozen, whatever `SCHEMA` becomes. */
const V1 = `
CREATE TABLE books (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, author TEXT NOT NULL, genre TEXT,
  status TEXT NOT NULL CHECK (status IN ('toRead', 'reading', 'finished')),
  cover TEXT, addedAt TEXT NOT NULL, finishedAt TEXT,
  overallRank INTEGER, genreRank INTEGER, rankedAt TEXT);
CREATE TABLE readings (
  id INTEGER PRIMARY KEY, bookId TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  date TEXT NOT NULL, minutes INTEGER NOT NULL CHECK (minutes > 0), createdAt TEXT NOT NULL);
CREATE INDEX readingsByDate ON readings(date);
CREATE TABLE notes (
  id INTEGER PRIMARY KEY, bookId TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  text TEXT NOT NULL, page INTEGER, chapter TEXT, createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL);
CREATE TABLE timer (
  id INTEGER PRIMARY KEY CHECK (id = 1), bookId TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  startedAt TEXT NOT NULL, elapsedMs INTEGER NOT NULL, runningSince TEXT);
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`;
/** 300 books in every status, ranked or not, with holes left by deletions. */
const DATA = `
WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 310)
INSERT INTO books SELECT 'local-a-' || i, 'L’été « ' || i || ' »', CASE WHEN i % 7 = 0 THEN '' ELSE 'Autrice' END,
  CASE WHEN i % 4 = 0 THEN NULL ELSE 'Genre ' || (i % 3) END,
  CASE i % 3 WHEN 0 THEN 'toRead' WHEN 1 THEN 'reading' ELSE 'finished' END,
  CASE WHEN i % 5 = 0 THEN 'photos/local-a-' || i || '.17.jpg' END, '2026-01-01T10:00:00.000Z',
  CASE WHEN i % 3 = 2 THEN '2026-02-01T10:00:00.000Z' END, CASE WHEN i % 6 = 2 THEN i END,
  CASE WHEN i % 12 = 2 THEN i END, CASE WHEN i % 6 = 2 THEN '2026-02-02T10:00:00.000Z' END FROM n;
DELETE FROM books WHERE rowid % 31 = 0;
INSERT INTO readings (bookId, date, minutes, createdAt)
  SELECT id, '2026-01-02', rowid, '2026-01-02T10:00:00.000Z' FROM books;
DELETE FROM readings WHERE id % 13 = 0;
INSERT INTO notes (bookId, text, page, chapter, createdAt, updatedAt)
  SELECT id, 'Un mot 📖', CASE WHEN rowid % 2 THEN rowid END, 'II', addedAt, addedAt FROM books;
INSERT INTO timer VALUES (1, 'local-a-1', '2026-12-17T10:00:00.000Z', 1234, NULL);
INSERT INTO settings VALUES ('onboarded', '1'), ('finishEdge', 'gilded');
`;

export async function openV1(): Promise<Db> {
  const db = openEmptyDb();
  await db.execAsync(`PRAGMA foreign_keys = ON; ${V1}`);
  await db.execAsync(DATA);
  return db;
}
/** As the 1.2 left it on a phone: the v1, then its only step, word for word. */
export async function openV12(): Promise<Db> {
  const db = await openV1();
  await db.execAsync(`ALTER TABLE books ADD COLUMN pages INTEGER; PRAGMA user_version = 1;
    UPDATE books SET pages = rowid * 3 WHERE rowid % 2 = 0`);
  return db;
}
/** As the 1.3 and the 1.4 left it: the 1.2, then the second step, word for word. */
export async function openV14(): Promise<Db> {
  const db = await openV12();
  await db.execAsync(`PRAGMA foreign_keys = OFF;
  CREATE TABLE newBooks (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, author TEXT NOT NULL, genre TEXT,
    status TEXT NOT NULL CHECK (status IN ('toRead', 'reading', 'finished', 'abandoned')),
    cover TEXT, addedAt TEXT NOT NULL, finishedAt TEXT,
    overallRank INTEGER, genreRank INTEGER, rankedAt TEXT, pages INTEGER);
  INSERT INTO newBooks (rowid, id, title, author, genre, status, cover, addedAt, finishedAt, overallRank, genreRank, rankedAt, pages)
    SELECT rowid, id, title, author, genre, status, cover, addedAt, finishedAt, overallRank, genreRank, rankedAt, pages
    FROM books;
  DROP TABLE books;
  ALTER TABLE newBooks RENAME TO books;
  PRAGMA user_version = 2; PRAGMA foreign_keys = ON`);
  return db;
}
/** Everything in the file: rows with their rowid, and the schema itself. */
export async function dump(db: Db) {
  const tables: Record<string, unknown[]> = {};
  for (const table of ['books', 'readings', 'notes', 'timer', 'settings', 'sqlite_schema'])
    tables[table] = await db.getAllAsync(`SELECT rowid AS row, * FROM ${table} ORDER BY rowid`);
  return tables;
}
export const version = async (db: Db) =>
  (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))!.user_version;
export const columns = async (db: Db) =>
  (await db.getAllAsync<{ name: string }>('PRAGMA table_info(books)')).map(({ name }) => name);
/** Every statement run, transactions aside. */
export function spy(db: Db, onExec: (sql: string) => void): Db {
  return { ...db, execAsync: async (sql) => { onExec(sql); await db.execAsync(sql); } };
}

/** Another object on the same connection, as expo-sqlite gives when its provider mounts again. */
export function reopen(db: Db): Db {
  const wait = () => new Promise<void>((resolve) => setImmediate(resolve));
  const slow = async <T>(run: () => Promise<T>) => {
    await wait();
    try {
      return await run();
    } finally {
      await wait();
    }
  };
  const execAsync = (sql: string) => slow(() => db.execAsync(sql));
  return {
    execAsync,
    runAsync: (sql, ...params) => slow(() => db.runAsync(sql, ...params)),
    getAllAsync: (sql, ...params) => slow(() => db.getAllAsync(sql, ...params)),
    getFirstAsync: (sql, ...params) => slow(() => db.getFirstAsync(sql, ...params)),
    withTransactionAsync: async (task) => { // word for word that of expo-sqlite
      try {
        await execAsync('BEGIN');
        await task();
        await execAsync('COMMIT');
      } catch (error) {
        await execAsync('ROLLBACK').catch(() => undefined);
        throw error;
      }
    },
  };
}
