import { space } from '../shared/theme';
import type { Typeface } from '../shared/typeface';

/** Around the segments: the border and the padding of the frame, on both sides. */
const FRAME = 10;
export const GAP = 4;
/** On each side of a label. */
export const PADDING = 4;
/** The labels in Georgia bold, the widest it gets, in sizes of `Muted`: À lire, En cours, Terminé, Abandonné. */
const LABELS = [2.802, 4.542, 4.408, 5.941].map((size) => size * 15);

/** On how many rows the four states fit without cutting a word: all on one, two by two, or one each. */
export function statusRows(width: number, fontScale: number, typeface: Typeface): 1 | 2 | 4 {
  const inner = width - 2 * space.m - FRAME;
  const words = LABELS.map((label) => label * typeface.width * fontScale + 2 * PADDING);
  if (words.reduce((sum, word) => sum + word, 0) + GAP * 3 <= inner) return 1;
  return Math.max(...words) <= (inner - GAP) / 2 ? 2 : 4;
}
