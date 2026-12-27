import { space } from '../shared/theme';
import { DYSLEXIC, USUAL } from '../shared/typeface';
import { dyslexicWidth } from '../test/openDyslexic';
import { sideBySide } from './sideBySide';

/** « Livres terminés » in capitals: Menlo and its letter spacing, or OpenDyslexic without any. */
const TITLE = 'LIVRES TERMINÉS';
const usualTitle = TITLE.length * (11 * 0.602 + 1.5);
const dyslexicTitle = dyslexicWidth(TITLE, 11 * DYSLEXIC.size);

test.each([320, 360, 375, 393, 411, 600, 1024])('%i de large : côte à côte, le titre tient sur une ligne', (width) => {
  const text = (width - 2 * space.m - space.m) / 2 - 2 * space.m - 2;
  for (const typeface of [USUAL, DYSLEXIC]) {
    for (const fontScale of [0.85, 1, 1.15, 1.3, 1.5, 2]) {
      if (!sideBySide(width, fontScale, typeface)) continue;
      const title = typeface.dyslexic ? dyslexicTitle : usualTitle;
      expect(title * fontScale).toBeLessThanOrEqual(text);
    }
  }
});

test('côte à côte sur un téléphone', () => {
  for (const width of [360, 375, 393, 411]) expect(sideBySide(width, 1, USUAL)).toBe(true);
});

test('l’une sous l’autre quand la place manque', () => {
  expect(sideBySide(320, 1, USUAL)).toBe(false);
  expect(sideBySide(411, 1, DYSLEXIC)).toBe(false);
  expect(sideBySide(411, 2, USUAL)).toBe(false);
});

test('côte à côte sur une tablette, même avec la police dyslexie', () => {
  expect(sideBySide(768, 1.5, DYSLEXIC)).toBe(true);
});
