import type { Db } from '../shared/db';
import { setSetting } from '../shared/settings';
import { createQueue } from '../shared/transaction';
import { getProgressMode, type ProgressMode } from './progress';

const other = (mode: ProgressMode): ProgressMode => (mode === 'pages' ? 'percent' : 'pages');

/** For a screen reader, instead of the long press. Android knows this name; iOS reads the label. */
export function toggleAction(mode: ProgressMode) {
  const label = other(mode) === 'percent' ? 'Afficher en pourcentage' : 'Afficher en pages';
  return { name: 'longpress', label };
}

/**
 * The choice shown changes at once, then is saved, one write at a time in the order of the
 * presses: the last one shown is the last one saved.
 */
export function createModeStore(db: Db, deliver: (mode: ProgressMode) => void) {
  const queue = createQueue();
  let shown: ProgressMode | null = null;
  let saved: ProgressMode = 'pages';
  let latest = 0;

  function show(mode: ProgressMode) {
    shown = mode;
    deliver(mode);
  }

  return {
    /** Never rejects: a choice that cannot be read shows the pages. */
    async load(): Promise<void> {
      const read = await getProgressMode(db).catch(() => saved);
      if (shown !== null) return;
      saved = read;
      show(read);
    },
    /** Rejects when the choice cannot be saved: the screen is back to the saved one. */
    async toggle(): Promise<void> {
      if (shown === null) return;
      const next = other(shown);
      const request = ++latest;
      show(next);
      await queue(async () => {
        try {
          await setSetting(db, 'progressMode', next === 'pages' ? null : next);
          saved = next;
        } catch (reason) {
          // A later press decides instead.
          if (request === latest) show(saved);
          throw reason;
        }
      });
    },
  };
}
