import { REST, TURN } from '../book3d/faceTransform';
import { DEFAULT_FINISH, type Finish } from '../book3d/finish';
import { part, settle, smooth, spring, UNLOCK } from './timing';

/** All there is to know to draw the book. Moves are in fractions of its height, angles in radians. */
export type BookPose = {
  turn: number;
  open: number;
  x: number;
  y: number;
  scale: number;
  opacity: number;
  /** From tucked in the pages (0) to hanging (1). */
  ribbon: number;
  /** Gilded from a half on. */
  gild: number;
};

const OPEN = { angle: 2.5, turn: 0.2, x: 0.34 };
/** Turned the other way: the ribbon and the edge of the pages in view. */
const SHOW = -0.7;
const STILL: BookPose = { turn: REST, open: 0, x: 0, y: 0, scale: 1, opacity: 1, ribbon: 0, gild: 0 };

/** Page 1, `t` milliseconds into its demo: it comes turning on itself, then opens. */
export function arrive(t: number): BookPose {
  'worklet';
  const landed = settle(part(t, 0, 1400));
  const open = smooth(part(t, 1300, 2500));
  return {
    ...STILL,
    turn: REST - TURN * (1 - landed) + (OPEN.turn - REST) * open,
    open: OPEN.angle * open,
    x: OPEN.x * open,
    y: 0.3 * (landed - 1),
    scale: 0.4 + 0.6 * spring(part(t, 0, 1200)),
    opacity: part(t, 0, 200),
  };
}

/** Page 4: it stands there as the page comes in, then receives its ribbon and its gilded edge. */
export function dressUp(t: number): BookPose {
  'worklet';
  const spin = part(t, UNLOCK.spin[0], UNLOCK.spin[1]);
  const hop = Math.sin(Math.PI * part(t, UNLOCK.ribbon, UNLOCK.ribbon + 400));
  return {
    ...STILL,
    turn: REST + (SHOW - REST) * smooth(part(t, 0, 700)) + TURN * smooth(spin),
    y: 0 - 0.04 * hop,
    scale: 1 + 0.04 * hop,
    ribbon: smooth(part(t, UNLOCK.ribbon, UNLOCK.ribbon + 450)),
    // Early in the spin, while the edge of the pages is on the far side.
    gild: spin > 0.35 ? 1 : 0,
  };
}

export type Look = 'bare' | 'ribboned' | 'gilded';

/** Worn by the book of the presentation only: the reader's own choice is never read nor written. */
export const FINISHES: Record<Look, Finish> = {
  bare: DEFAULT_FINISH,
  ribboned: { ...DEFAULT_FINISH, ribbon: 'red' },
  gilded: { edge: 'gilded', ribbon: 'red' },
};

export function wornBy({ ribbon, gild }: BookPose): Look {
  'worklet';
  if (gild >= 0.5) return 'gilded';
  return ribbon > 0 ? 'ribboned' : 'bare';
}
