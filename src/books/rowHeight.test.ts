import { DYSLEXIC, USUAL } from '../shared/typeface';
import { rowHeight } from './rowHeight';

test('une ligne ne descend pas sous la hauteur de sa couverture', () => {
  expect(rowHeight(USUAL, 1)).toBe(88);
  expect(rowHeight(DYSLEXIC, 1)).toBe(88);
});
test('elle suit la taille de police du système', () => {
  expect(rowHeight(USUAL, 2)).toBe((25 + 22) * 2 + 16);
  expect(rowHeight(USUAL, 2, true)).toBe((25 + 22 + 22) * 2 + 16);
});
test('la police adaptée, plus haute, a la place de ses deux ou trois lignes', () => {
  // Drawn lines: at least the leading of the font.
  expect(rowHeight(DYSLEXIC, 2)).toBeGreaterThanOrEqual((17 + 15) * DYSLEXIC.size * DYSLEXIC.leading * 2 + 16);
  expect(rowHeight(DYSLEXIC, 2, true)).toBeGreaterThanOrEqual((17 + 15 + 15) * DYSLEXIC.size * DYSLEXIC.leading * 2 + 16);
});
