import { addBook } from '../books/books';
import { columns, dump, openV1, openV12, reopen, spy, version } from '../test/oldDatabases';
import { openEmptyDb, openTestDb } from '../test/openTestDb';
import type { Db } from './db';
import { migrate } from './migrations';

const LATEST = 2;

test('une base de la v1 remplie gagne la colonne, sans qu’une ligne bouge', async () => {
  const db = await openV1();
  const before = await dump(db);
  expect(before.books).toHaveLength(300);
  await migrate(db);
  const after = await dump(db);
  expect(after.books).toEqual(before.books!.map((book) => ({ ...(book as object), pages: null })));
  for (const table of ['readings', 'notes', 'timer', 'settings']) expect(after[table]).toEqual(before[table]);
  expect(await version(db)).toBe(LATEST);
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
  expect(run.join()).not.toMatch(/ALTER|DROP|user_version|OFF/);
});

test('une base neuve a les mêmes colonnes qu’une base mise à jour', async () => {
  const [fresh, updated] = [await openTestDb(), await openV1()];
  await migrate(updated);
  expect(await columns(fresh)).toEqual(await columns(updated));
  expect(await columns(fresh)).toContain('pages');
  expect(await version(fresh)).toBe(LATEST);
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
  expect(await version(db)).toBe(LATEST);
});

test('interrompue juste avant la fin : la version aussi est annulée', async () => {
  const db = await openV1();
  const before = await dump(db);
  const cut: Db = {
    ...db,
    withTransactionAsync: (task) => db.withTransactionAsync(async () => {
      await task();
      expect(await version(db)).toBe(LATEST);
      throw new Error('coupure');
    }),
  };
  await expect(migrate(cut)).rejects.toThrow('coupure');
  expect(await dump(db)).toEqual(before);
  expect(await version(db)).toBe(0);
});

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
    expect(await version(db)).toBe(LATEST);
    expect((await dump(db)).books).toEqual(before.books!.map((book) => ({ ...(book as object), pages: null })));
  },
);

test('un échec ne bloque pas l’ouverture suivante', async () => {
  const db = await openV1();
  const broken = spy(db, () => { throw new Error('disque plein'); });
  const results = await Promise.allSettled([migrate(broken), migrate(db)]);
  expect(results.map(({ status }) => status)).toEqual(['rejected', 'fulfilled']);
  expect(await version(db)).toBe(LATEST);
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

/** Without the definition of `books`, the only one the step replaces. */
const others = ({ sqlite_schema: schema = [] }: Awaited<ReturnType<typeof dump>>) =>
  (schema as { name: string; sql: string }[])
    .filter(({ name }) => !name.includes('books'))
    .map(({ name, sql }) => [name, sql]);

describe.each([['de la v1', openV1], ['de la 1.2', openV12]])('l’état abandonné, base %s', (_name, open) => {
  test('tout est identique, rowid et clés étrangères compris', async () => {
    const db = await open();
    const before = await dump(db);
    expect([before.books, before.readings, before.notes, before.timer].map((rows) => rows!.length > 0)).not.toContain(false);
    await migrate(db);
    const after = await dump(db);
    expect(after.books).toEqual(before.books!.map((book) => ({ pages: null, ...(book as object) })));
    for (const table of ['readings', 'notes', 'timer', 'settings']) expect(after[table]).toEqual(before[table]);
    expect(others(after)).toEqual(others(before));
    expect(after.sqlite_schema).toHaveLength(before.sqlite_schema!.length);
    expect(await db.getAllAsync('PRAGMA foreign_key_check')).toEqual([]);
    expect(await db.getAllAsync('PRAGMA integrity_check')).toEqual([{ integrity_check: 'ok' }]);
  });

  test('« abandonné » est accepté, un état inconnu reste refusé', async () => {
    const db = await open();
    const set = (status: string) => db.runAsync('UPDATE books SET status = ? WHERE id = ?', status, 'local-a-1');
    await expect(set('abandoned')).rejects.toThrow('CHECK');
    await migrate(db);
    await set('abandoned');
    await expect(set('lu')).rejects.toThrow('CHECK');
    await expect(db.runAsync("UPDATE books SET title = NULL WHERE id = 'local-a-1'")).rejects.toThrow('NOT NULL');
    await expect(db.runAsync("UPDATE books SET id = 'local-a-2' WHERE id = 'local-a-1'")).rejects.toThrow('UNIQUE');
  });

  test('supprimer un livre efface toujours ses lectures, ses notes et son minuteur, pas ceux des autres', async () => {
    const db = await open();
    await migrate(db);
    const before = await dump(db);
    await db.runAsync("DELETE FROM books WHERE id = 'local-a-1'");
    const after = await dump(db);
    const kept = (rows: unknown[] = []) => rows.filter((row) => (row as { bookId: string }).bookId !== 'local-a-1');
    expect(after.readings).toEqual(kept(before.readings));
    expect(after.notes).toEqual(kept(before.notes));
    expect(after.readings!.length).toBe(before.readings!.length - 1);
    expect(after.timer).toEqual([]);
  });

  test.each(['CREATE', 'INSERT', 'DROP', 'RENAME', 'user_version', 'COMMIT'])(
    'arrêtée à %s : rien n’a changé, les clés étrangères sont remises, elle recommence',
    async (at) => {
      const db = await open();
      const [before, from] = [await dump(db), await version(db)];
      await expect(migrate(cutAt(db, at))).rejects.toThrow('disque plein');
      expect(await dump(db)).toEqual(before);
      expect(await version(db)).toBe(from);
      expect(await db.getFirstAsync('PRAGMA foreign_keys')).toEqual({ foreign_keys: 1 });
      await migrate(db);
      expect((await dump(db)).readings).toEqual(before.readings);
      expect(await version(db)).toBe(LATEST);
    },
  );
});

/** Runs each statement of a step on its own, and fails instead of the one that starts like `at`. */
function cutAt(db: Db, at: string): Db {
  const isCut = (sql: string) =>
    at === 'user_version' || at === 'RENAME' ? sql.includes(at) : sql.trim().startsWith(at) && !sql.includes('IF NOT EXISTS');
  const execAsync = async (sql: string) => {
    for (const statement of sql.split(';').filter((part) => part.trim() !== '')) {
      if (isCut(statement)) throw new Error('disque plein');
      await db.execAsync(statement);
    }
  };
  return {
    ...db,
    execAsync,
    withTransactionAsync: async (task) => {
      await execAsync('BEGIN');
      try {
        await task();
        await execAsync('COMMIT');
      } catch (error) {
        await execAsync('ROLLBACK');
        throw error;
      }
    },
  };
}

test('une transaction déjà ouverte garde les clés étrangères : la migration refuse d’effacer quoi que ce soit', async () => {
  const db = await openV12();
  const before = await dump(db);
  // SQLite ignores the PRAGMA while the transaction of another object is open; it ends just after.
  await db.execAsync('BEGIN');
  const late = spy(db, () => undefined);
  const blocked: Db = {
    ...late,
    withTransactionAsync: async (task) => {
      await db.execAsync('COMMIT');
      await db.withTransactionAsync(task);
    },
  };
  await expect(migrate(blocked)).rejects.toThrow('Vos données n’ont pas pu être mises à jour.');
  expect(await dump(db)).toEqual(before);
  await migrate(db);
  expect((await dump(db)).readings).toEqual(before.readings);
});

test('une lecture orpheline d’avant n’empêche pas la mise à jour, et ne disparaît pas', async () => {
  const db = await openV12();
  await db.execAsync(`PRAGMA foreign_keys = OFF;
    INSERT INTO readings (bookId, date, minutes, createdAt) VALUES ('parti', '2026-01-01', 5, 'd')`);
  const before = await dump(db);
  await migrate(db);
  expect((await dump(db)).readings).toEqual(before.readings);
  expect(await version(db)).toBe(LATEST);
});

test('déjà à jour, les clés étrangères ne sont jamais coupées : un écran peut écrire', async () => {
  const db = await openTestDb();
  const run: string[] = [];
  await migrate(spy(db, (sql) => run.push(sql)));
  expect(run.join()).not.toContain('OFF');
});
