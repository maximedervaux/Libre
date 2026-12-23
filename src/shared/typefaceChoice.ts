import { createChoice } from './choice';
import type { Db } from './db';
import { getSetting, setSetting } from './settings';

/**
 * The font for dyslexia, or the usual one. `loadFont` is awaited before anything is drawn with it:
 * a font that cannot be loaded is never shown.
 */
export function createTypefaceChoice(
  db: Db, loadFont: () => Promise<void>, deliver: (dyslexic: boolean) => void,
) {
  const choice = createChoice(
    {
      initial: false,
      read: async () => {
        if ((await getSetting(db, 'dyslexicFont')) === null) return false;
        await loadFont();
        return true;
      },
      write: (dyslexic) => setSetting(db, 'dyslexicFont', dyslexic ? '1' : null),
    },
    deliver,
  );
  /** What the last press asked for, while its font loads. */
  let asked: boolean | null = null;

  return {
    /** Never rejects: at worst, the usual font. */
    load: choice.load,
    /** Rejects when the font cannot be loaded or the choice saved: the screen is as before. */
    async toggle(): Promise<void> {
      const shown = choice.shown();
      if (!shown) return;
      const next = !(asked ?? shown.value);
      asked = next;
      try {
        if (next) await loadFont();
        // Another press has changed its mind meanwhile.
        if (asked !== next) return;
      } catch (reason) {
        asked = null;
        throw reason;
      }
      asked = null;
      await choice.set(next);
    },
  };
}
