import { addDays, toLocalDate } from '../shared/dates';
import type { Db } from '../shared/db';
import type { AchievementId } from './catalog';

type Counts = {
  anyBook: number;
  french: number;
  night: number;
  finished: number;
  ranked: number;
  notes: number;
  minutes: number;
};

/**
 * `createdAt` is UTC: 'localtime' reads its hour on the phone's clock, so 23 h 30 in Paris counts
 * whatever the offset that day. From 23 h included to 4 h excluded. A bookmark without words is
 * not a note; a book ranked in its genre only is ranked, as in the activity list.
 */
const COUNTS = `SELECT
  EXISTS (SELECT 1 FROM books) AS anyBook,
  EXISTS (SELECT 1 FROM books WHERE id LIKE '9782%' OR id LIKE '97910%') AS french,
  EXISTS (SELECT 1 FROM readings
    WHERE CAST(strftime('%H', createdAt, 'localtime') AS INTEGER) NOT BETWEEN 4 AND 22) AS night,
  (SELECT COUNT(*) FROM books WHERE status = 'finished') AS finished,
  (SELECT COUNT(*) FROM books WHERE overallRank IS NOT NULL OR genreRank IS NOT NULL) AS ranked,
  (SELECT COUNT(*) FROM notes WHERE trim(text) != '') AS notes,
  (SELECT COALESCE(SUM(minutes), 0) FROM readings) AS minutes`;

/** Longest run of following days, in days sorted and without repeats. */
function longestRun(dates: string[]): number {
  let longest = 0;
  let run = 0;
  let previous = '';
  for (const date of dates) {
    run = previous !== '' && addDays(previous, 1) === date ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = date;
  }
  return longest;
}

/**
 * Worked out from the data each time, never stored: an imported backup brings its achievements.
 * Cheap enough for every focus of the home screen: one row of counts, one list of reading days.
 */
export async function computeUnlocked(db: Db, now: Date): Promise<Set<AchievementId>> {
  const [counts, days] = await Promise.all([
    db.getFirstAsync<Counts>(COUNTS),
    // A day after today, from a phone whose clock was ahead, does not make a run.
    db.getAllAsync<{ date: string }>(
      'SELECT DISTINCT date FROM readings WHERE date <= ? ORDER BY date', toLocalDate(now),
    ),
  ]);
  const unlocked = new Set<AchievementId>();
  if (!counts) return unlocked;
  const reached: [AchievementId, boolean][] = [
    ['firstPage', counts.anyBook === 1],
    ['cocorico', counts.french === 1],
    ['nightOwl', counts.night === 1],
    ['lastWord', counts.finished >= 1],
    ['sevenDays', longestRun(days.map((row) => row.date)) >= 7],
    ['jury', counts.ranked >= 3],
    ['quill', counts.notes >= 10],
    ['bookworm', counts.finished >= 10],
    ['hundredHours', counts.minutes >= 100 * 60],
  ];
  for (const [id, yes] of reached) if (yes) unlocked.add(id);
  return unlocked;
}
