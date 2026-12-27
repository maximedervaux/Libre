import { formatDate, formatMinutes, toLocalDate } from '../shared/dates';
import type { Reading } from './readings';

export type Recap = {
  total: number;
  sessions: number;
  /** Minutes of one session, rounded. */
  average: number;
  /** Local days: the first session, and the day finished or the last session if later. */
  from: string;
  to: string;
  minutes: Map<string, number>;
};

/** Null without any reading: nothing to tell. */
export function recapOf(readings: Reading[], finishedAt: string | null): Recap | null {
  if (readings.length === 0) return null;
  const minutes = new Map<string, number>();
  let total = 0;
  for (const { date, minutes: read } of readings) {
    minutes.set(date, (minutes.get(date) ?? 0) + read);
    total += read;
  }
  const dates = readings.map(({ date }) => date).sort();
  const last = dates[dates.length - 1] ?? '';
  const finished = finishedAt === null ? '' : toLocalDate(new Date(finishedAt));
  return {
    total,
    sessions: readings.length,
    average: Math.round(total / readings.length),
    from: dates[0] ?? '',
    to: finished > last ? finished : last,
    minutes,
  };
}

/** One session has no average: it would only repeat the total. */
export function sessionsLabel({ sessions, average }: Pick<Recap, 'sessions' | 'average'>): string {
  if (sessions === 1) return '1 séance';
  return `${sessions} séances, ${formatMinutes(average)} en moyenne`;
}

export function periodLabel({ from, to }: Pick<Recap, 'from' | 'to'>): string {
  if (from === to) return `Le ${formatDate(from)}`;
  return `Du ${formatDate(from)} au ${formatDate(to)}`;
}
