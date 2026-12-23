import { accents, colors } from '../shared/theme';
import { LAST_SPINE } from './timing';

/** Backs of books, from left to right: height against the tallest, width against that height. */
export const SPINES = [
  { height: 0.86, width: 0.17, color: colors.ink, band: accents.peach },
  { height: 0.74, width: 0.13, color: accents.butter, band: colors.ink },
  { height: 0.96, width: 0.2, color: colors.danger, band: accents.butter },
  { height: 0.8, width: 0.12, color: colors.paper, band: colors.danger },
  { height: 0.88, width: 0.16, color: accents.lavender, band: colors.ink },
  { height: 0.7, width: 0.19, color: accents.sage, band: colors.ink },
  { height: 0.92, width: 0.13, color: colors.levels[3], band: colors.paper },
  { height: 1, width: 0.18, color: colors.ink, band: accents.lavender },
  { height: 0.84, width: 0.15, color: accents.butter, band: colors.danger },
] as const;

/** How far the last book leans, in radians. */
export const LEAN = 0.2;
/** How much higher a book comes from, against the tallest. */
export const LIFT = 0.3;
/** The line of the shelf goes on past the books, on each side, against the tallest. */
const OVERHANG = 0.16;

const TALLEST = 260;
/** Between two books, in points: they stand apart, however small. */
const GAP = 1;

/** The room the last one needs to lean: its top touches its neighbour. */
const LEANING = (SPINES[LAST_SPINE]?.height ?? 0) * Math.sin(LEAN);
const ACROSS = SPINES.reduce((sum, { width }) => sum + width, 0) + LEANING + 2 * OVERHANG;

/** The shelf and its books. `left` of a book is from the start of the shelf, `bottom` from that of the stage. */
export function shelfLayout(stage: number, width: number) {
  const tallest = Math.min(TALLEST, (width - 48 - GAP * LAST_SPINE) / ACROSS, (stage * 0.9) / (1 + LIFT));
  const length = tallest * ACROSS + GAP * LAST_SPINE;
  let next = tallest * OVERHANG;
  const spines = SPINES.map((spine, index) => {
    const left = next + (index === LAST_SPINE ? tallest * LEANING : 0);
    next = left + tallest * spine.width + GAP;
    return { left, width: tallest * spine.width, height: tallest * spine.height };
  });
  // A little above the middle of what is left, the books that come in aside.
  const bottom = Math.max(stage * 0.07, (stage - tallest * (1 + LIFT)) / 2);
  return { tallest, length, left: (width - length) / 2, bottom, spines };
}
