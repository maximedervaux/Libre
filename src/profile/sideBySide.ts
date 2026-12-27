import { space } from '../shared/theme';
import type { Typeface } from '../shared/typeface';

/** « LIVRES TERMINÉS », the longest line: 15 letters of the fixed-width font at 11, spaced by 1.5. */
const TITLE = 15 * (11 * 0.602 + 1.5);
/** On both sides of a card's text: its padding and its border. */
const FRAME = 2 * (space.m + 1);

/** Whether the two totals of the profile fit on one row, with their titles on a single line. */
export function sideBySide(width: number, fontScale: number, typeface: Typeface): boolean {
  const card = (width - 3 * space.m) / 2;
  return TITLE * typeface.width * fontScale <= card - FRAME;
}
