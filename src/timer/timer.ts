import { insertReading } from '../readings/readings';
import { toLocalDate } from '../shared/dates';
import type { Db } from '../shared/db';
import { inTransaction } from '../shared/transaction';

/** Rests on stored times only: nothing has to run while the phone is locked or the app closed. */
export type Timer = {
  bookId: string;
  startedAt: string;
  /** Time read before the last pause. */
  elapsedMs: number;
  /** Null while paused. */
  runningSince: string | null;
};

const MINUTE = 60_000;
const DAY_IN_MINUTES = 24 * 60;

export function getTimer(db: Db): Promise<Timer | null> {
  return db.getFirstAsync<Timer>('SELECT bookId, startedAt, elapsedMs, runningSince FROM timer');
}

export async function startTimer(db: Db, bookId: string, now: Date): Promise<void> {
  // The table holds a single row: two starts at once cannot both succeed.
  const { changes } = await db.runAsync(
    'INSERT OR IGNORE INTO timer (id, bookId, startedAt, elapsedMs, runningSince) VALUES (1, ?, ?, 0, ?)',
    bookId, now.toISOString(), now.toISOString(),
  );
  if (changes === 0) throw new Error('Une lecture est déjà en cours.');
}

/** Does nothing if already paused. */
export async function pauseTimer(db: Db, now: Date): Promise<void> {
  const timer = await getTimer(db);
  if (!timer?.runningSince) return;
  await db.runAsync(
    'UPDATE timer SET elapsedMs = ?, runningSince = NULL WHERE runningSince = ?',
    elapsed(timer, now), timer.runningSince,
  );
}

/** Does nothing if already running. */
export async function resumeTimer(db: Db, now: Date): Promise<void> {
  await db.runAsync(
    'UPDATE timer SET runningSince = ? WHERE runningSince IS NULL', now.toISOString(),
  );
}

/** Records the session on the local day it started, and clears the timer. */
export async function finishTimer(db: Db, minutes: number, now: Date): Promise<void> {
  await inTransaction(db, async () => {
    const timer = await getTimer(db);
    const { changes } = await db.runAsync('DELETE FROM timer');
    if (!timer || changes === 0) throw new Error('Aucune lecture en cours.');
    await insertReading(db, timer.bookId, toLocalDate(new Date(timer.startedAt)), minutes, now);
  });
}

/** Only the timer started at `startedAt`: a timer started since is left alone. */
export async function discardTimer(db: Db, startedAt: string): Promise<void> {
  await db.runAsync('DELETE FROM timer WHERE startedAt = ?', startedAt);
}

/** In milliseconds. A clock moved back adds nothing, and takes nothing away. */
export function elapsed(timer: Timer, now: Date): number {
  if (timer.runningSince === null) return timer.elapsedMs;
  return timer.elapsedMs + Math.max(0, now.getTime() - new Date(timer.runningSince).getTime());
}

/** Whole minutes to suggest, within what a reading accepts. */
export function sessionMinutes(ms: number): number {
  return Math.min(DAY_IN_MINUTES, Math.max(1, Math.round(ms / MINUTE)));
}

/** mm:ss, then h:mm:ss. */
export function formatElapsed(ms: number): string {
  'worklet';
  const seconds = Math.floor(ms / 1000);
  const hours = Math.floor(seconds / 3600);
  const rest = [Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
  return hours === 0 ? rest : `${hours}:${rest}`;
}
