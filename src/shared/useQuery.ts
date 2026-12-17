import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import type { Db } from './db';

type Outcome<T> = { data?: T; failure?: { error: unknown } };

/** Delivers the outcome of the latest load only, and nothing once stopped. */
export function createLoader<T>(deliver: (outcome: Outcome<T>) => void) {
  let active = false;
  let latest = 0;
  return {
    start() {
      active = true;
    },
    stop() {
      active = false;
      latest++;
    },
    async run(load: () => Promise<T>): Promise<void> {
      if (!active) return;
      const request = ++latest;
      let outcome: Outcome<T>;
      try {
        outcome = { data: await load() };
      } catch (error) {
        outcome = { failure: { error } };
      }
      if (request === latest) deliver(outcome);
    },
  };
}

/**
 * Reads the database on every focus. `load` must be stable (`useCallback`). `reload` does nothing
 * while the screen is not focused: the next focus reads again. A failed read is thrown while
 * rendering, for the ErrorBoundary.
 */
export function useQuery<T>(load: (db: Db) => Promise<T>): {
  data: T | undefined;
  reload: () => void;
} {
  const db = useSQLiteContext();
  const [outcome, setOutcome] = useState<Outcome<T>>({});
  const [loader] = useState(() => createLoader<T>(setOutcome));
  const reload = useCallback(() => void loader.run(() => load(db)), [db, load, loader]);

  useFocusEffect(
    useCallback(() => {
      loader.start();
      reload();
      return () => loader.stop();
    }, [loader, reload]),
  );

  if (outcome.failure) throw outcome.failure.error;
  return { data: outcome.data, reload };
}
