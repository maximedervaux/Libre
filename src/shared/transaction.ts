import type { Db } from './db';

/** Runs one action at a time, in the order of the calls. A failure does not stop the next ones. */
export function createQueue() {
  let last = Promise.resolve();
  return function run(action: () => Promise<void>): Promise<void> {
    const done = last.then(action);
    last = done.catch(() => undefined);
    return done;
  };
}

const queues = new WeakMap<Db, ReturnType<typeof createQueue>>();

/**
 * The only way to open a transaction: two at once on the same connection would break each other.
 * The task must not call `inTransaction` itself: it would wait for its own end.
 */
export function inTransaction(db: Db, task: () => Promise<void>): Promise<void> {
  let queue = queues.get(db);
  if (!queue) {
    queue = createQueue();
    queues.set(db, queue);
  }
  return queue(() => db.withTransactionAsync(task));
}
