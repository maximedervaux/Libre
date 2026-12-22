import { createQueue } from './transaction';

type Source<T> = {
  /** Shown when the choice cannot be read. */
  initial: T;
  read: () => Promise<T>;
  write: (value: T) => Promise<void>;
};

/**
 * A setting shown everywhere at once. It changes on screen first, then is saved, one write at a
 * time in the order of the presses: the last one shown is the last one saved.
 */
export function createChoice<T>({ initial, read, write }: Source<T>, deliver: (value: T) => void) {
  const queue = createQueue();
  let shown: { value: T } | null = null;
  let saved = initial;
  let latest = 0;

  function show(value: T) {
    shown = { value };
    deliver(value);
  }

  return {
    /** Null until it has been read. */
    shown: () => shown,
    /** Never rejects: a choice that cannot be read shows the initial one. */
    load: async (): Promise<void> => {
      const value = await read().catch(() => initial);
      if (shown !== null) return;
      saved = value;
      show(value);
    },
    /** Rejects when the choice cannot be saved: the screen is back to the saved one. */
    set: async (value: T): Promise<void> => {
      const request = ++latest;
      show(value);
      await queue(async () => {
        try {
          await write(value);
          saved = value;
        } catch (reason) {
          // A later press decides instead.
          if (request === latest) show(saved);
          throw reason;
        }
      });
    },
  };
}
