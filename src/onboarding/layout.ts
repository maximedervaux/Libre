import { lineOf, type Typeface } from '../shared/typeface';

/** Where the book stands in its stage. */
export type Box = { center: number; height: number };

const MARGIN = 16;
const TALLEST = 360;

/**
 * The two scenes of the book. How far it reaches from its centre during its demo, against its
 * height: measured on the drawing, the nearest edges being the largest (layout.test.ts). `width`
 * is for a book open, or turning on itself; `strip`, the share of the stage kept under it.
 */
const REACH = {
  arrive: { above: 0.88, below: 0.58, width: 1.42, strip: 0 },
  unlock: { above: 0.66, below: 0.62, width: 0.9, strip: 0.34 },
} as const;
export type Scene = keyof typeof REACH;

export function stripHeight(scene: Scene, stage: number): number {
  return stage * REACH[scene].strip;
}

export function bookBox(scene: Scene, stage: number, width: number): Box {
  const { above, below, width: across } = REACH[scene];
  const room = stage - stripHeight(scene, stage);
  const reach = above + below;
  const height = Math.min(TALLEST, (width - 2 * MARGIN) / across, room / reach);
  return { center: (room * above) / reach, height };
}

/** The book found by the scan. In the public domain, and its cover is drawn by the app. */
export const BOOK = { title: 'Candide', author: 'Voltaire' } as const;
/** Width of a cover against its height. */
export const COVER_RATIO = 2 / 3;

/** The sheet of the book found, and the sizes of its texts. */
export function sheetLayout(stage: number, width: number) {
  const height = Math.min(stage * 0.86, (width - 56) * 0.58, 280);
  return { height, width: height / 0.58, padding: height * 0.09, title: height * 0.165, author: height * 0.09 };
}

/** The timer as large as the page allows, and the bars of the week under it. */
export function timerLayout(stage: number, width: number, typeface: Typeface) {
  const leading = lineOf(typeface, 1, 1.25);
  // Five characters of a fixed-width font, 0.6 of its size each.
  const size = Math.min((width - 48) / 3, (stage * 0.56) / leading, 220);
  const line = size * leading;
  return { size, line, gap: stage * 0.05, chart: Math.min(stage * 0.34, line * 0.95) };
}
