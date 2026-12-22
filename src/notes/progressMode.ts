import { createChoice } from '../shared/choice';
import type { Db } from '../shared/db';
import { setSetting } from '../shared/settings';
import { getProgressMode, type ProgressMode } from './progress';

const other = (mode: ProgressMode): ProgressMode => (mode === 'pages' ? 'percent' : 'pages');

/** For a screen reader, instead of the long press. Android knows this name; iOS reads the label. */
export function toggleAction(mode: ProgressMode) {
  const label = other(mode) === 'percent' ? 'Afficher en pourcentage' : 'Afficher en pages';
  return { name: 'longpress', label };
}

/** Pages or percentage, for every progress of the app. */
export function createModeStore(db: Db, deliver: (mode: ProgressMode) => void) {
  const choice = createChoice<ProgressMode>(
    {
      initial: 'pages',
      read: () => getProgressMode(db),
      write: (mode) => setSetting(db, 'progressMode', mode === 'pages' ? null : mode),
    },
    deliver,
  );
  return {
    load: choice.load,
    /** Rejects when the choice cannot be saved: the screen is back to the saved one. */
    async toggle(): Promise<void> {
      const shown = choice.shown();
      if (shown) await choice.set(other(shown.value));
    },
  };
}
