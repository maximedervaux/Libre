import { LAST } from './pages';

/** Where a page leaves room for its demo, from the top of the screen. */
export type Stage = { y: number; height: number };
/** Where the book stands on a page. */
export type Box = { center: number; height: number };

const MARGIN = 16;
const TALLEST = 360;
/** Share of the stage kept under the book: the timer, the achievement. */
const STRIP = [0, 0, 0.26, 0.34, 0];
/**
 * How far the book reaches from its centre during its demo, against its height: measured on the
 * drawing, the nearest edges being the largest (layout.test.ts). The scan frame needs more.
 */
const ABOVE = [0.88, 0.75, 0.62, 0.66, 0.93];
const BELOW = [0.58, 0.75, 0.54, 0.62, 0.61];
/** Its width against its height: open, or turning on itself. */
const WIDTH = [1.42, 0.9, 0.9, 0.9, 1.42];
const LEAN = 0.35;

/** The page nearest to where the pager is. */
export function pageAt(scroll: number, width: number): number {
  'worklet';
  if (width <= 0) return 0;
  return Math.min(LAST, Math.max(0, Math.round(scroll / width)));
}

/** The book leans while a finger moves from one page to the next, and only then. */
export function swing(scroll: number, width: number): number {
  'worklet';
  if (width <= 0) return 0;
  return LEAN * Math.abs(Math.sin((Math.PI * scroll) / width));
}

export function stripHeight(page: number, stage: number): number {
  return stage * (STRIP[page] ?? 0);
}

export function bookBox({ y, height }: Stage, page: number, width: number): Box {
  const room = height - stripHeight(page, height);
  const above = ABOVE[page] ?? 1;
  const reach = above + (BELOW[page] ?? 1);
  const widest = (width - 2 * MARGIN) / (WIDTH[page] ?? 1);
  return { center: y + (room * above) / reach, height: Math.min(TALLEST, widest, room / reach) };
}
