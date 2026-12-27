import { space } from '../shared/theme';
import { DYSLEXIC, USUAL } from '../shared/typeface';
import { dyslexicWidth } from '../test/openDyslexic';
import { statusRows } from './statusRows';

/** The four labels, with their width in Georgia bold, the widest it gets (Noto Serif is narrower), from the size. */
const LABELS: [string, number][] = [
  ['À lire', 2.802],
  ['En cours', 4.542],
  ['Terminé', 4.408],
  ['Abandonné', 5.941],
];
const drawn = ([label, georgia]: [string, number], dyslexic: boolean) =>
  dyslexic ? dyslexicWidth(label, 15 * DYSLEXIC.size) : georgia * 15;

test.each([320, 360, 375, 393, 411, 440, 600, 768, 1024])('%i de large : aucun mot n’est coupé, rangée par rangée', (width) => {
  for (const typeface of [USUAL, DYSLEXIC]) {
    for (const fontScale of [0.85, 1, 1.15, 1.3, 1.5, 2]) {
      const rows = statusRows(width, fontScale, typeface);
      const inner = width - 2 * space.m - 10;
      const words = LABELS.map((label) => drawn(label, typeface.dyslexic) * fontScale + 8);
      const perRow = 4 / rows;
      for (let row = 0; row < rows; row++) {
        const mine = words.slice(row * perRow, (row + 1) * perRow);
        // One row: each segment is as wide as its word. Several: equal segments, the widest word fits.
        const needed = rows === 1 ? mine.reduce((a, b) => a + b, 0) + 4 * (perRow - 1) : Math.max(...mine);
        const room = rows === 1 ? inner : (inner - 4 * (perRow - 1)) / perRow;
        expect(needed).toBeLessThanOrEqual(room);
      }
    }
  }
});

test('une ligne sur un téléphone', () => {
  for (const width of [360, 375, 393, 411, 600]) expect(statusRows(width, 1, USUAL)).toBe(1);
  expect(statusRows(320, 1, USUAL)).toBe(2);
  expect(statusRows(411, 1.15, USUAL)).toBe(1);
});
test('deux lignes avec la police dyslexie', () => {
  expect(statusRows(360, 1, DYSLEXIC)).toBe(2);
});
test('quatre lignes quand deux ne tiennent plus', () => {
  expect(statusRows(320, 2, USUAL)).toBe(4);
});
