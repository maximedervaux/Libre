import { formatElapsed } from '../timer/timer';

/** How far `t` is between two instants, from 0 to 1. */
export function part(t: number, from: number, to: number): number {
  'worklet';
  return Math.min(1, Math.max(0, (t - from) / (to - from)));
}

/** Starts and stops gently. */
export function smooth(p: number): number {
  'worklet';
  return p * p * (3 - 2 * p);
}

/** Arrives fast, then slows down. */
export function settle(p: number): number {
  'worklet';
  return 1 - (1 - p) ** 3;
}

/** Goes a little too far, then comes back. */
export function spring(p: number): number {
  'worklet';
  const back = 1.4;
  return 1 + (back + 1) * (p - 1) ** 3 + back * (p - 1) ** 2;
}

/** Falls, and bounces once. */
function drop(p: number): number {
  'worklet';
  if (p < 0.6) return (p / 0.6) ** 2;
  return 1 - 0.12 * (1 - ((p - 0.8) / 0.2) ** 2);
}

/** How long each demo lasts, in milliseconds. Nothing moves afterwards. */
export const DURATIONS = [2500, 1700, 2600, 2700, 2100] as const;

/** When each demo does what, in milliseconds from the moment its page becomes the current one. */
export const UNLOCK = { card: 250, ribbon: 850, spin: [1450, 2700] } as const;
const SCAN = { sweep: [200, 1000], frame: [1000, 1350], sheet: [1050, 1600], text: [1250, 1650] } as const;
const READ = [200, 2300] as const;
const WEEK = { first: 1300, step: 110, rise: 550 } as const;
const SHELF = { first: 200, step: 130, slide: 420, leans: [1650, 2100] } as const;

/** The scan: how far the beam went, what is left of the barcode, and what has come of the rest. */
export function scanAt(t: number) {
  'worklet';
  const found = smooth(part(t, SCAN.frame[0], SCAN.frame[0] + 150));
  return {
    beam: part(t, SCAN.sweep[0], SCAN.sweep[1]),
    code: 1 - found,
    /** The frame opens, and fades as it does. */
    frame: settle(part(t, SCAN.frame[0], SCAN.frame[1])),
    sheet: spring(part(t, SCAN.sheet[0], SCAN.sheet[1])),
    text: smooth(part(t, SCAN.text[0], SCAN.text[1])),
  };
}

const SESSION = 25 * 60_000;

/** What the timer of the demo reads, from 00:00 to 25:00. */
export function timerText(t: number): string {
  'worklet';
  return formatElapsed(SESSION * smooth(part(t, READ[0], READ[1])));
}

/** How far the bar of a day, from Monday (0), has risen. */
export function barAt(day: number, t: number): number {
  'worklet';
  const start = WEEK.first + WEEK.step * day;
  return settle(part(t, start, start + WEEK.rise));
}

/** The one that leans on the others. */
export const LAST_SPINE = 8;

/** A book on its way to the shelf: how far above it still is, and how far it leans, from 0 to 1. */
export function spineAt(index: number, t: number) {
  'worklet';
  const start = SHELF.first + SHELF.step * index;
  return {
    opacity: part(t, start, start + 100),
    lift: 1 - settle(part(t, start, start + SHELF.slide)),
    lean: index === LAST_SPINE ? drop(part(t, SHELF.leans[0], SHELF.leans[1])) : 0,
  };
}
