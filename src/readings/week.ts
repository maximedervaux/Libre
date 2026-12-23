import { formatMinutes, formatWeekday } from '../shared/dates';

export type WeekDay = {
  date: string;
  /** « Aujourd’hui : 25 min », « lundi 21 décembre : 40 min » : shown, and said by a screen reader. */
  line: string;
  /** Minutes read against the most read day of the week, from 0 to 1. */
  share: number;
  /** After today: it cannot be chosen. */
  toCome: boolean;
};

export function weekOf(days: string[], minutes: Map<string, number>, today: string): WeekDay[] {
  const week = days.map((date) => ({ date, read: minutes.get(date) ?? 0 }));
  const most = Math.max(1, ...week.map(({ read }) => read));
  return week.map(({ date, read }) => ({
    date,
    line: `${date === today ? 'Aujourd’hui' : formatWeekday(date)} : ${formatMinutes(read)}`,
    share: read / most,
    toCome: date > today,
  }));
}

/** Of the days that can be chosen: it keeps the place of all the others. At equal length, the last: « dimanche » is wider than « mercredi ». */
export function longestLine(week: WeekDay[]): string {
  return week.reduce(
    (longest, { line, toCome }) => (!toCome && line.length >= longest.length ? line : longest), '',
  );
}
