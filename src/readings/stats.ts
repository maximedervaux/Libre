import type { Book } from '../books/books';
import { addDays, shortMonth } from '../shared/dates';
import type { Db } from '../shared/db';

type Level = 0 | 1 | 2 | 3 | 4;

export type Day = { date: string; minutes: number; level: Level };

const WEEKS = 53;

/** Minutes of each day with a reading since `from`, all books together. */
export async function minutesByDate(db: Db, from: string): Promise<Map<string, number>> {
  const days = await db.getAllAsync<{ date: string; minutes: number }>(
    'SELECT date, SUM(minutes) AS minutes FROM readings WHERE date >= ? GROUP BY date', from,
  );
  return new Map(days.map(({ date, minutes }) => [date, minutes]));
}

export function mondayOf(date: string): string {
  const [year = 0, month = 0, day = 0] = date.split('-').map(Number);
  const weekday = new Date(year, month - 1, day).getDay(); // 0 is Sunday
  return addDays(date, -((weekday + 6) % 7));
}

/** From Monday to Sunday. */
export function weekDays(today: string): string[] {
  const monday = mondayOf(today);
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

/** First day of the year grid. */
export function yearStart(today: string): string {
  return addDays(mondayOf(today), -7 * (WEEKS - 1));
}

function levelOf(minutes: number): Level {
  if (minutes >= 60) return 4;
  if (minutes >= 30) return 3;
  if (minutes >= 15) return 2;
  return minutes > 0 ? 1 : 0;
}

/** One column per week, the current one last. Days to come are null. */
export function yearGrid(minutes: Map<string, number>, today: string): (Day | null)[][] {
  const start = yearStart(today);
  return Array.from({ length: WEEKS }, (_week, week) =>
    Array.from({ length: 7 }, (_day, day) => {
      const date = addDays(start, week * 7 + day);
      if (date > today) return null;
      const read = minutes.get(date) ?? 0;
      return { date, minutes: read, level: levelOf(read) };
    }),
  );
}

/**
 * Month names, each on the week of the 1st. A name takes `columns` weeks: from the latest month
 * back, one that would touch the next name or the edge is left out.
 */
export function monthLabels(
  grid: (Day | null)[][],
  columns: number,
): { week: number; name: string }[] {
  const labels: { week: number; name: string }[] = [];
  let limit = grid.length;
  for (let week = grid.length - columns; week >= 0; week--) {
    const first = grid[week]?.find((day) => day?.date.endsWith('-01'));
    if (!first || week + columns > limit) continue;
    labels.unshift({ week, name: shortMonth(first.date) });
    limit = week;
  }
  return labels;
}

/** By the year on the phone's calendar: dates are stored in UTC. Without a date, in the total only. */
export function finishedCounts(books: Book[], year: number): { year: number; total: number } {
  const finished = books.filter(({ status }) => status === 'finished');
  const inYear = finished.filter(
    ({ finishedAt }) => finishedAt !== null && new Date(finishedAt).getFullYear() === year,
  );
  return { year: inYear.length, total: finished.length };
}
