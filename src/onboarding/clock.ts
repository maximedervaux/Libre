import { LAST } from './pages';

/** The page nearest to where the pager is. */
export function pageAt(scroll: number, width: number): number {
  'worklet';
  if (width <= 0) return 0;
  return Math.min(LAST, Math.max(0, Math.round(scroll / width)));
}

/** Whether any of page `index` is on screen, the pager being at `position` pages from the first. */
export function isSeen(index: number, position: number): boolean {
  'worklet';
  // Not quite 1: phones round where the pager stops.
  return Math.abs(index - position) < 0.99;
}

/**
 * The instant each page keeps while another is current. The one left (-1: none) stops at `t`, and
 * a page that went out of sight goes back to its start: nothing ever jumps on screen.
 */
export function keptInstants(
  kept: readonly number[], left: number, t: number, position: number,
): readonly number[] {
  'worklet';
  const next = kept.map((instant, index) =>
    !isSeen(index, position) ? 0 : index === left ? t : instant);
  return next.some((instant, index) => instant !== kept[index]) ? next : kept;
}
