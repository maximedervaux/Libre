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
export function drop(p: number): number {
  'worklet';
  if (p < 0.6) return (p / 0.6) ** 2;
  return 1 - 0.12 * (1 - ((p - 0.8) / 0.2) ** 2);
}

/** When each demo does what, in milliseconds from the moment its page becomes the current one. */
export const SCAN = { sweep: [250, 1350], found: 1350, book: 1500 } as const;
export const READ = [250, 4750] as const;
export const UNLOCK = { card: 350, ribbon: 1150, spin: [2000, 3300] } as const;
export const CLOSE = { cover: [800, 1550], fall: [1450, 2100], ground: 1840 } as const;

const SESSION = 25 * 60_000;

/** What the timer of the demo reads, from 00:00 to 25:00. */
export function timerText(t: number): string {
  'worklet';
  return formatElapsed(SESSION * smooth(part(t, READ[0], READ[1])));
}
