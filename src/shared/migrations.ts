import { type Db, SCHEMA } from './db';
import { createQueue, inTransaction } from './transaction';

/**
 * What `SCHEMA` cannot do on a phone already in use, oldest first. Step n brings `user_version`
 * from n - 1 to n. Only add steps at the end: one already shipped never changes.
 */
const STEPS = [
  'ALTER TABLE books ADD COLUMN pages INTEGER',
  // SQLite cannot change a CHECK: `books` is made again with « abandoned ». The rowids are copied,
  // because they are the order the books were added in. The other tables refer to it by its name.
  `CREATE TABLE newBooks (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, author TEXT NOT NULL, genre TEXT,
    status TEXT NOT NULL CHECK (status IN ('toRead', 'reading', 'finished', 'abandoned')),
    cover TEXT, addedAt TEXT NOT NULL, finishedAt TEXT,
    overallRank INTEGER, genreRank INTEGER, rankedAt TEXT, pages INTEGER);
  INSERT INTO newBooks (rowid, id, title, author, genre, status, cover, addedAt, finishedAt, overallRank, genreRank, rankedAt, pages)
    SELECT rowid, id, title, author, genre, status, cover, addedAt, finishedAt, overallRank, genreRank, rankedAt, pages
    FROM books;
  DROP TABLE books;
  ALTER TABLE newBooks RENAME TO books`,
  // The page moves from the notes to the book: taken over first, then the notes without a text go,
  // which were only there to hold it. The last backup is counted without them, or its reminder
  // would come too late.
  `ALTER TABLE books ADD COLUMN currentPage INTEGER;
  ALTER TABLE books ADD COLUMN pageAt TEXT;
  UPDATE books SET (currentPage, pageAt) = (
    SELECT page, createdAt FROM notes
    WHERE bookId = books.id AND page IS NOT NULL ORDER BY id DESC LIMIT 1);
  UPDATE settings SET value = json_set(value, '$.size',
      (value ->> '$.size') - (SELECT COUNT(*) FROM notes WHERE trim(text) = ''))
    WHERE key = 'lastBackup' AND json_valid(value);
  DELETE FROM notes WHERE trim(text) = ''`,
];

const FAILED = 'Vos données n’ont pas pu être mises à jour.';

/**
 * One for the whole app: a provider mounted again during `migrate` gets another `Db` on the same
 * native connection, which `inTransaction`, with a queue for each `Db`, does not see. The second
 * BEGIN would fail, and its ROLLBACK would undo the first migration halfway.
 */
const inOrder = createQueue();

/**
 * Runs at every opening. All in one transaction, `user_version` included: interrupted, nothing
 * has changed and it starts again next time.
 */
export function migrate(db: Db): Promise<void> {
  return inOrder(() => runSteps(db));
}

async function runSteps(db: Db): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version > STEPS.length) {
    throw new Error('Vos données viennent d’une version plus récente de Libre.');
  }
  const steps = STEPS.slice(version);
  try {
    // With foreign keys on, dropping `books` would delete every reading, note and timer. Never
    // turned off without a step to run: a screen may already be writing on the same connection.
    if (steps.length > 0) await db.execAsync('PRAGMA foreign_keys = OFF');
    await inTransaction(db, async () => {
      await db.execAsync(SCHEMA);
      if (steps.length > 0) await applySteps(db, steps);
    });
  } finally {
    // Set per connection, and ignored inside a transaction: before and after, never within.
    await db.execAsync('PRAGMA foreign_keys = ON');
  }
}

async function applySteps(db: Db, steps: string[]): Promise<void> {
  // The PRAGMA is ignored, without an error, if another transaction was open just before.
  const keys = await db.getFirstAsync<{ foreign_keys: number }>('PRAGMA foreign_keys');
  if (keys?.foreign_keys !== 0) throw new Error(FAILED);
  const before = await countOrphans(db);
  for (const step of steps) await db.execAsync(step);
  // One that was there before must not lock the reader out for ever.
  if ((await countOrphans(db)) > before) throw new Error(FAILED);
  await db.execAsync(`PRAGMA user_version = ${STEPS.length}`); // takes no bound parameter
}

/** Readings, notes or timer without their book. */
async function countOrphans(db: Db): Promise<number> {
  return (await db.getAllAsync('PRAGMA foreign_key_check')).length;
}
