import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import type { Db } from './db';

type Outcome<T> = { data?: T; failure?: { error: unknown } };

/** Delivers the outcome of the latest load only, and nothing once stopped. */
export function createLoader<T>(deliver: (outcome: Outcome<T>) => void) {
  let current: (() => Promise<T>) | null = null;
  let latest = 0;
  let changes = 0;

  async function run(): Promise<void> {
    if (current === null || changes > 0) return;
    const request = ++latest;
    let outcome: Outcome<T>;
    try {
      outcome = { data: await current() };
    } catch (error) {
      outcome = { failure: { error } };
    }
    if (request === latest) deliver(outcome);
  }

  return {
    start(load: () => Promise<T>) {
      current = load;
      void run();
    },
    stop() {
      current = null;
      latest++;
    },
    reload: () => void run(),
    /** Reads again once the last change has ended: before that, older data would come back. */
    change: async (write: () => Promise<void>): Promise<void> => {
      changes++;
      latest++;
      try {
        await write();
      } finally {
        changes--;
        void run();
      }
    },
  };
}

/**
 * Reads the database on every focus. `load` must be stable (`useCallback`). `reload` does nothing
 * while the screen is not focused: the next focus reads again. `change` is for data already shown
 * as changed, before it is written. A failed read is thrown while rendering, for the ErrorBoundary.
 */
export function useQuery<T>(load: (db: Db) => Promise<T>): {
  data: T | undefined;
  reload: () => void;
  change: (write: () => Promise<void>) => Promise<void>;
} {
  const db = useSQLiteContext();
  const [outcome, setOutcome] = useState<Outcome<T>>({});
  const [loader] = useState(() => createLoader<T>(setOutcome));

  useFocusEffect(
    useCallback(() => {
      loader.start(() => load(db));
      return () => loader.stop();
    }, [db, load, loader]),
  );

  if (outcome.failure) throw outcome.failure.error;
  return { data: outcome.data, reload: loader.reload, change: loader.change };
}
