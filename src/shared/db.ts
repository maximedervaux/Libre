import type { SQLiteDatabase } from 'expo-sqlite';

type Param = string | number | null;

/** The slice of SQLite the app uses; `node:sqlite` implements it in tests. */
export type Db = Pick<SQLiteDatabase, 'execAsync' | 'withTransactionAsync'> & {
  runAsync(sql: string, ...params: Param[]): Promise<{ lastInsertRowId: number; changes: number }>;
  getAllAsync<T>(sql: string, ...params: Param[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, ...params: Param[]): Promise<T | null>;
};

/**
 * The tables as the v1 made them, created when missing. A phone already in use keeps its own:
 * a column is added by a step of `migrations.ts`, never here.
 */
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS books (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, author TEXT NOT NULL, genre TEXT,
  status TEXT NOT NULL CHECK (status IN ('toRead', 'reading', 'finished')),
  cover TEXT, addedAt TEXT NOT NULL, finishedAt TEXT,
  overallRank INTEGER, genreRank INTEGER, rankedAt TEXT);
CREATE TABLE IF NOT EXISTS readings (
  id INTEGER PRIMARY KEY, bookId TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  date TEXT NOT NULL, minutes INTEGER NOT NULL CHECK (minutes > 0), createdAt TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS readingsByDate ON readings(date);
CREATE TABLE IF NOT EXISTS notes (
  id INTEGER PRIMARY KEY, bookId TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  text TEXT NOT NULL, page INTEGER, chapter TEXT, createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS timer (
  id INTEGER PRIMARY KEY CHECK (id = 1), bookId TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  startedAt TEXT NOT NULL, elapsedMs INTEGER NOT NULL, runningSince TEXT);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`;
