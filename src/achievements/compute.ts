import { addDays, toLocalDate } from '../shared/dates';
import type { Db } from '../shared/db';
import type { AchievementId } from './catalog';

type Counts = {
  books: number;
  french: number;
  morning: number;
  lunch: number;
  night: number;
  weekend: number;
  bestDay: number;
  finished: number;
  short: number;
  long: number;
  sameAuthor: number;
  genres: number;
  bestYear: number;
  abandoned: number;
  ranked: number;
  notes: number;
  minutes: number;
};

/**
 * `createdAt` and `finishedAt` are UTC: 'localtime' reads them on the phone's clock, so 23 h 30 in
 * Paris counts whatever the offset that day. Each span of hours leaves its last hour out. A note
 * without words is not a note; a book ranked in its genre only is ranked, as in the activity list.
 * `?1` is today: a later day, from a phone whose clock was ahead, makes no weekend.
 */
const COUNTS = `WITH
  done AS (SELECT * FROM books WHERE status = 'finished'),
  hours AS (SELECT DISTINCT CAST(strftime('%H', createdAt, 'localtime') AS INTEGER) AS hour FROM readings)
SELECT
  (SELECT COUNT(*) FROM books) AS books,
  EXISTS (SELECT 1 FROM books WHERE id LIKE '9782%' OR id LIKE '97910%') AS french,
  EXISTS (SELECT 1 FROM hours WHERE hour BETWEEN 5 AND 7) AS morning,
  EXISTS (SELECT 1 FROM hours WHERE hour BETWEEN 12 AND 13) AS lunch,
  EXISTS (SELECT 1 FROM hours WHERE hour NOT BETWEEN 4 AND 22) AS night,
  EXISTS (SELECT 1 FROM readings AS saturday JOIN readings AS sunday
    ON sunday.date = date(saturday.date, '+1 day')
    WHERE strftime('%w', saturday.date) = '6' AND sunday.date <= ?1) AS weekend,
  (SELECT COALESCE(MAX(total), 0) FROM
    (SELECT SUM(minutes) AS total FROM readings GROUP BY date)) AS bestDay,
  (SELECT COUNT(*) FROM done) AS finished,
  EXISTS (SELECT 1 FROM done WHERE pages < 100) AS short,
  EXISTS (SELECT 1 FROM done WHERE pages >= 500) AS long,
  (SELECT COALESCE(MAX(total), 0) FROM
    (SELECT COUNT(*) AS total FROM done WHERE author != '' GROUP BY author)) AS sameAuthor,
  (SELECT COUNT(DISTINCT genre) FROM done) AS genres,
  (SELECT COALESCE(MAX(total), 0) FROM
    (SELECT COUNT(*) AS total FROM done WHERE finishedAt IS NOT NULL
      GROUP BY strftime('%Y', finishedAt, 'localtime'))) AS bestYear,
  EXISTS (SELECT 1 FROM books WHERE status = 'abandoned') AS abandoned,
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
  const today = toLocalDate(now);
  const [counts, days] = await Promise.all([
    db.getFirstAsync<Counts>(COUNTS, today),
    // A day after today, from a phone whose clock was ahead, does not make a run.
    db.getAllAsync<{ date: string }>(
      'SELECT DISTINCT date FROM readings WHERE date <= ? ORDER BY date', today,
    ),
  ]);
  const unlocked = new Set<AchievementId>();
  if (!counts) return unlocked;
  const run = longestRun(days.map((row) => row.date));
  const reached: [AchievementId, boolean][] = [
    ['firstPage', counts.books >= 1],
    ['margin', counts.notes >= 1],
    ['cocorico', counts.french === 1],
    ['lunchBreak', counts.lunch === 1],
    ['earlyBird', counts.morning === 1],
    ['nightOwl', counts.night === 1],
    ['weekend', counts.weekend === 1],
    ['twoHours', counts.bestDay >= 2 * 60],
    ['lastWord', counts.finished >= 1],
    ['shortBook', counts.short === 1],
    ['noGrudge', counts.abandoned === 1],
    ['sevenDays', run >= 7],
    ['jury', counts.ranked >= 3],
    ['tenHours', counts.minutes >= 10 * 60],
    ['brick', counts.long === 1],
    ['quill', counts.notes >= 10],
    ['faithful', counts.sameAuthor >= 3],
    ['shelf', counts.books >= 25],
    ['eclectic', counts.genres >= 5],
    ['bookworm', counts.finished >= 10],
    ['twelveBooks', counts.bestYear >= 12],
    ['thirtyDays', run >= 30],
    ['critic', counts.ranked >= 20],
    ['chronicler', counts.notes >= 50],
    ['bibliovore', counts.finished >= 25],
    ['hundredHours', counts.minutes >= 100 * 60],
    ['hundredDays', days.length >= 100],
    ['library', counts.books >= 100],
    ['fiveHundredHours', counts.minutes >= 500 * 60],
    ['hundredBooks', counts.finished >= 100],
  ];
  for (const [id, yes] of reached) if (yes) unlocked.add(id);
  return unlocked;
}
