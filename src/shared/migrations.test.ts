import { addBook } from '../books/books';
import { openEmptyDb, openTestDb } from '../test/openTestDb';
import type { Db } from './db';
import { migrate } from './migrations';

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

async function openV1(): Promise<Db> {
  const db = openEmptyDb();
  await db.execAsync(`PRAGMA foreign_keys = ON; ${V1}`);
  await db.execAsync(DATA);
  return db;
}
/** Everything in the file: rows with their rowid, and the schema itself. */
async function dump(db: Db) {
  const tables: Record<string, unknown[]> = {};
  for (const table of ['books', 'readings', 'notes', 'timer', 'settings', 'sqlite_schema'])
    tables[table] = await db.getAllAsync(`SELECT rowid AS row, * FROM ${table} ORDER BY rowid`);
  return tables;
}
const version = async (db: Db) =>
  (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))!.user_version;
const columns = async (db: Db) =>
  (await db.getAllAsync<{ name: string }>('PRAGMA table_info(books)')).map(({ name }) => name);
/** Every statement run, transactions aside. */
function spy(db: Db, onExec: (sql: string) => void): Db {
  return { ...db, execAsync: async (sql) => { onExec(sql); await db.execAsync(sql); } };
}

test('une base de la v1 remplie gagne la colonne, sans qu’une ligne bouge', async () => {
  const db = await openV1();
  const before = await dump(db);
  expect(before.books).toHaveLength(300);
  await migrate(db);
  const after = await dump(db);
  expect(after.books).toEqual(before.books!.map((book) => ({ ...(book as object), pages: null })));
  for (const table of ['readings', 'notes', 'timer', 'settings']) expect(after[table]).toEqual(before[table]);
  expect(await version(db)).toBe(1);
  expect(await db.getAllAsync('PRAGMA foreign_key_check')).toEqual([]);
  expect(await db.getAllAsync('PRAGMA integrity_check')).toEqual([{ integrity_check: 'ok' }]);
});

test('à la deuxième ouverture, rien ne se rejoue', async () => {
  const db = await openV1();
  await migrate(db);
  await db.runAsync("UPDATE books SET pages = 380 WHERE id = 'local-a-1'");
  const before = await dump(db);
  const run: string[] = [];
  await migrate(spy(db, (sql) => run.push(sql)));
  expect(await dump(db)).toEqual(before);
  expect(run.join()).not.toMatch(/ALTER|user_version/);
});

test('une base neuve a les mêmes colonnes qu’une base mise à jour', async () => {
  const [fresh, updated] = [await openTestDb(), await openV1()];
  await migrate(updated);
  expect(await columns(fresh)).toEqual(await columns(updated));
  expect(await columns(fresh)).toContain('pages');
  expect(await version(fresh)).toBe(1);
});

test('interrompue avant d’écrire la version : rien n’est appliqué, et elle se rejoue', async () => {
  const db = await openV1();
  const before = await dump(db);
  const cut = spy(db, (sql) => {
    if (sql.includes('user_version')) throw new Error('coupure');
  });
  await expect(migrate(cut)).rejects.toThrow('coupure');
  expect(await dump(db)).toEqual(before);
  expect(await version(db)).toBe(0);
  await migrate(db);
  expect(await columns(db)).toContain('pages');
  expect(await version(db)).toBe(1);
});

test('interrompue juste avant la fin : la version aussi est annulée', async () => {
  const db = await openV1();
  const before = await dump(db);
  const cut: Db = {
    ...db,
    withTransactionAsync: (task) => db.withTransactionAsync(async () => {
      await task();
      expect(await version(db)).toBe(1);
      throw new Error('coupure');
    }),
  };
  await expect(migrate(cut)).rejects.toThrow('coupure');
  expect(await dump(db)).toEqual(before);
  expect(await version(db)).toBe(0);
});

/** Another object on the same connection, as expo-sqlite gives when its provider mounts again. */
function reopen(db: Db): Db {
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

test.each(Array.from({ length: 20 }, (_, delay) => delay))(
  'deux ouvertures en même temps sur la même connexion, à %i tours d’écart',
  async (delay) => {
    const db = await openV1();
    const before = await dump(db);
    const first = migrate(reopen(db));
    first.catch(() => undefined);
    for (let i = 0; i < delay; i++) await new Promise((resolve) => setImmediate(resolve));
    const results = await Promise.allSettled([first, migrate(reopen(db))]);
    expect(results.map(({ status }) => status)).toEqual(['fulfilled', 'fulfilled']);
    expect(await version(db)).toBe(1);
    expect((await dump(db)).books).toEqual(before.books!.map((book) => ({ ...(book as object), pages: null })));
  },
);

test('un échec ne bloque pas l’ouverture suivante', async () => {
  const db = await openV1();
  const broken = spy(db, () => { throw new Error('disque plein'); });
  const results = await Promise.allSettled([migrate(broken), migrate(db)]);
  expect(results.map(({ status }) => status)).toEqual(['rejected', 'fulfilled']);
  expect(await version(db)).toBe(1);
});

test('une base d’une version plus récente est refusée, intacte', async () => {
  const db = await openV1();
  await db.execAsync('DROP TABLE settings; CREATE TABLE settings (key TEXT, extra TEXT); PRAGMA user_version = 7');
  const before = await dump(db);
  await expect(migrate(db)).rejects.toThrow('Vos données viennent d’une version plus récente de Libre.');
  expect(await dump(db)).toEqual(before);
  expect(await version(db)).toBe(7);
});

test.each([['neuve', async () => openEmptyDb()], ['de la v1', openV1]])(
  'base %s : supprimer un livre supprime encore ses lectures',
  async (_name, open) => {
    const db = await open();
    await db.execAsync('PRAGMA foreign_keys = OFF'); // as on a new connection of expo-sqlite
    await migrate(db);
    expect(await db.getFirstAsync('PRAGMA foreign_keys')).toEqual({ foreign_keys: 1 });
    const { id } = await addBook(db, { title: 'T', author: '', genre: null, isbn: '' }, new Date());
    await db.runAsync("INSERT INTO readings (bookId, date, minutes, createdAt) VALUES (?, '2026-12-17', 5, 'd')", id);
    await db.runAsync('DELETE FROM books');
    expect(await db.getAllAsync('SELECT * FROM readings')).toEqual([]);
  },
);
