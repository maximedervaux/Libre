import { space } from '../shared/theme';
import { lineOf, type Typeface } from '../shared/typeface';

/** The height of its cover, and some air. */
const MIN_HEIGHT = 88;

/**
 * The list needs the height of a row before drawing it: a line of `Body` (title), one of `Muted`
 * (author), and one more when something is written under the author, at the system font size.
 */
export function rowHeight(typeface: Typeface, fontScale: number, third = false): number {
  const muted = lineOf(typeface, 15, 22);
  const text = lineOf(typeface, 17, 25) + muted + (third ? muted : 0);
  return Math.max(MIN_HEIGHT, Math.ceil(text * fontScale) + space.m);
}
