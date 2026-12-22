import { type Db, SCHEMA } from './db';
import { createQueue, inTransaction } from './transaction';

/**
 * What `SCHEMA` cannot do on a phone already in use, oldest first. Step n brings `user_version`
 * from n - 1 to n. Only add steps at the end: one already shipped never changes.
 */
const STEPS = ['ALTER TABLE books ADD COLUMN pages INTEGER'];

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
  // Set per connection, and ignored inside a transaction.
  await db.execAsync('PRAGMA foreign_keys = ON');
  await inTransaction(db, async () => {
    const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    const version = row?.user_version ?? 0;
    if (version > STEPS.length) {
      throw new Error('Vos données viennent d’une version plus récente de Libre.');
    }
    await db.execAsync(SCHEMA);
    if (version === STEPS.length) return;
    for (const step of STEPS.slice(version)) await db.execAsync(step);
    await db.execAsync(`PRAGMA user_version = ${STEPS.length}`); // takes no bound parameter
  });
}
