import { addDays, parseMinutes, toLocalDate } from '../shared/dates';

/** "Today" and "yesterday" stay words until saved: the panel may stay open past midnight. */
export type DayChoice = 'today' | 'yesterday' | { day: string };

/** A preset in minutes, "other" for the typed field, null before any choice. */
export type DurationChoice = number | 'other' | null;

export const PRESET_MINUTES = [15, 30, 45, 60] as const;

/** The local day, YYYY-MM-DD, that the reading counts for. */
export function dayOf(choice: DayChoice, now: Date): string {
  const today = toLocalDate(now);
  if (choice === 'today') return today;
  if (choice === 'yesterday') return addDays(today, -1);
  return choice.day;
}

/**
 * A day picked in the calendar stays that date, even today's or yesterday's. A future day, which
 * the calendar forbids, becomes today's date.
 */
export function dayChoice(picked: Date, now: Date): DayChoice {
  const day = toLocalDate(picked);
  const today = toLocalDate(now);
  return { day: day > today ? today : day };
}

export function minutesOf(choice: DurationChoice, typed: string): number | null {
  if (choice === 'other') return parseMinutes(typed);
  return choice;
}
