import type { Db } from './db';

/** Runs one action at a time, in the order of the calls. A failure does not stop the next ones. */
export function createQueue() {
  let last: Promise<unknown> = Promise.resolve();
  return function run<T>(action: () => Promise<T>): Promise<T> {
    const done = last.then(action);
    last = done.catch(() => undefined);
    return done;
  };
}

const queues = new WeakMap<Db, ReturnType<typeof createQueue>>();

/**
 * The only way to open a transaction: two at once on the same connection would break each other.
 * The task must not call `inTransaction` itself: it would wait for its own end.
 *
 * expo-sqlite runs everything on one connection: a write made outside `inTransaction` while a
 * transaction is open joins it, and is committed or rolled back with it.
 * `withExclusiveTransactionAsync` would avoid that, but it opens a second connection, on which
 * `PRAGMA foreign_keys` (set per connection, in `migrate`) is off: no ON DELETE CASCADE there.
 */
export function inTransaction(db: Db, task: () => Promise<void>): Promise<void> {
  let queue = queues.get(db);
  if (!queue) {
    queue = createQueue();
    queues.set(db, queue);
  }
  return queue(() => db.withTransactionAsync(task));
}
