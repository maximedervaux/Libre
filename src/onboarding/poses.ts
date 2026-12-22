import { REST, TURN } from '../book3d/faceTransform';
import { DEFAULT_FINISH, type Finish } from '../book3d/finish';
import { CLOSE, drop, part, READ, SCAN, settle, smooth, spring, UNLOCK } from './timing';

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

/** How long each demo lasts, in milliseconds. Nothing moves afterwards. */
export const DURATIONS = [2500, 2700, 4800, 3300, 2400] as const;
/** From one page to the next, the book goes from the pose it has to the one of the demo. */
export const BLEND = 450;

const OPEN = { angle: 2.5, turn: 0.2, x: 0.34 };
/** Turned the other way: the ribbon and the edge of the pages in view. */
const SHOW = -0.7;
const LAID = -0.55;
const STILL: BookPose = { turn: REST, open: 0, x: 0, y: 0, scale: 1, opacity: 1, ribbon: 0, gild: 0 };

function arrive(t: number): BookPose {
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

function appear(t: number): BookPose {
  'worklet';
  return {
    ...STILL,
    turn: REST - TURN * (1 - settle(part(t, SCAN.book, 2700))),
    scale: 0.2 + 0.8 * spring(part(t, SCAN.book, SCAN.book + 750)),
    opacity: part(t, SCAN.book, SCAN.book + 120),
  };
}

function dressUp(t: number): BookPose {
  'worklet';
  const spin = part(t, UNLOCK.spin[0], UNLOCK.spin[1]);
  const hop = Math.sin(Math.PI * part(t, UNLOCK.ribbon, UNLOCK.ribbon + 400));
  return {
    ...STILL,
    turn: REST + (SHOW - REST) * smooth(part(t, 0, 800)) + TURN * smooth(spin),
    y: 0 - 0.04 * hop,
    scale: 1 + 0.04 * hop,
    ribbon: smooth(part(t, UNLOCK.ribbon, UNLOCK.ribbon + 450)),
    // Early in the spin, while the edge of the pages is on the far side.
    gild: spin > 0.35 ? 1 : 0,
  };
}

function close(t: number): BookPose {
  'worklet';
  const open = smooth(part(t, 0, 650)) * (1 - smooth(part(t, CLOSE.cover[0], CLOSE.cover[1])));
  const lifted = smooth(part(t, 0, 650)) * (1 - drop(part(t, CLOSE.fall[0], CLOSE.fall[1])));
  return {
    ...STILL,
    turn: LAID + (OPEN.turn - LAID) * open,
    open: OPEN.angle * open,
    x: OPEN.x * open,
    y: 0 - 0.12 * lifted,
    ribbon: 1,
    gild: 1,
  };
}

/** The book of page `page`, `t` milliseconds into its demo. */
export function poseAt(page: number, t: number): BookPose {
  'worklet';
  if (page === 0) return arrive(t);
  if (page === 1) return appear(t);
  if (page === 2) return { ...STILL, turn: REST + TURN * smooth(part(t, READ[0], READ[1])) };
  if (page === 3) return dressUp(t);
  return close(t);
}

/** Before the first demo. */
export const HIDDEN: BookPose = poseAt(0, 0);

/** Between two poses, by the shortest turn. `k` from 0 to 1. */
export function blend(from: BookPose, to: BookPose, k: number): BookPose {
  'worklet';
  if (k >= 1) return to;
  const mix = (a: number, b: number) => a + (b - a) * k;
  const near = from.turn - TURN * Math.round((from.turn - to.turn) / TURN);
  return {
    turn: mix(near, to.turn),
    open: mix(from.open, to.open),
    x: mix(from.x, to.x),
    y: mix(from.y, to.y),
    scale: mix(from.scale, to.scale),
    opacity: mix(from.opacity, to.opacity),
    ribbon: mix(from.ribbon, to.ribbon),
    gild: mix(from.gild, to.gild),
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

/** Every page keeps the instant it was left at: it slides away as it was, without a jump. */
export function pausedAt(paused: readonly number[], page: number, t: number): number[] {
  'worklet';
  return paused.map((instant, index) => (index === page ? t : instant));
}
