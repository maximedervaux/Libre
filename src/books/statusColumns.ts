import { space } from '../shared/theme';
import type { Typeface } from '../shared/typeface';

/** Around the segments: the border and the padding of the frame, on both sides. */
const FRAME = 10;
export const GAP = 4;
/** On each side of a label. */
export const PADDING = 4;
/** « Abandonné », the longest label, in bold: against the size of `Muted`. */
const LONGEST = 6 * 15;

/** How many states fit side by side without cutting a word: all four, two, or one a row. */
export function statusColumns(width: number, fontScale: number, typeface: Typeface): 4 | 2 | 1 {
  const inner = width - 2 * space.m - FRAME;
  const label = LONGEST * typeface.width * fontScale;
  const fits = (columns: number) => (inner - GAP * (columns - 1)) / columns - 2 * PADDING >= label;
  return fits(4) ? 4 : fits(2) ? 2 : 1;
}
