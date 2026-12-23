import { DYSLEXIC, USUAL } from '../shared/typeface';
import { dyslexicWidth } from '../test/openDyslexic';
import { statusColumns } from './statusColumns';

/** « Abandonné » in Georgia bold, the widest it gets on iOS; Noto Serif, on Android, is narrower. */
const WIDEST_USUAL = 5.941 * 15;
const drawn = (dyslexic: boolean) =>
  dyslexic ? dyslexicWidth('Abandonné', 15 * DYSLEXIC.size) : WIDEST_USUAL;

test.each([320, 360, 375, 393, 411, 440, 600, 768, 1024])('%i de large : « Abandonné » n’est jamais coupé', (width) => {
  for (const typeface of [USUAL, DYSLEXIC]) {
    for (const fontScale of [0.85, 1, 1.15, 1.3, 1.5, 2]) {
      const columns = statusColumns(width, fontScale, typeface);
      // Screen margins, border and padding of the frame, gaps, then the padding of a segment.
      const room = (width - 32 - 10 - 4 * (columns - 1)) / columns - 8;
      expect(drawn(typeface.dyslexic) * fontScale).toBeLessThanOrEqual(room);
    }
  }
});

test('deux rangées de deux sur un téléphone, une seule quand la place ne manque pas', () => {
  for (const width of [320, 360, 393, 411])
    for (const typeface of [USUAL, DYSLEXIC]) expect(statusColumns(width, 1, typeface)).toBe(2);
  expect(statusColumns(600, 1, USUAL)).toBe(4);
  expect(statusColumns(768, 1, DYSLEXIC)).toBe(4);
});
test('un par rangée quand deux ne tiennent plus', () => {
  expect(statusColumns(320, 2, USUAL)).toBe(1);
});
