import type { Db } from '../shared/db';
import { getSetting } from '../shared/settings';

/** `pages` is null when the book has no number of pages. */
type Progress = { page: number; pages: number | null };

export type ProgressMode = 'pages' | 'percent';

/** The page of the last note added with one. A note with only a chapter does not count. */
export function getProgress(db: Db, bookId: string): Promise<Progress | null> {
  return db.getFirstAsync<Progress>(
    `SELECT notes.page, books.pages FROM notes JOIN books ON books.id = notes.bookId
     WHERE notes.bookId = ? AND notes.page IS NOT NULL
     ORDER BY notes.id DESC LIMIT 1`,
    bookId,
  );
}

/** `ratio` goes from 0 to 1, null without a total. `spoken` is for the screen reader. */
export function formatProgress(
  { page, pages }: Progress,
  mode: ProgressMode,
): { text: string; ratio: number | null; spoken: string } {
  if (pages === null || pages < 1) {
    const text = `Page ${page}`;
    return { text, ratio: null, spoken: text };
  }
  // A page beyond the end counts as the last one.
  const reached = Math.min(page, pages);
  const inPages = `Page ${reached} sur ${pages}`;
  // Multiplied first: 29 / 100 * 100 is just under 29.
  const inPercent = `${Math.floor((reached * 100) / pages)} %`;
  return {
    text: mode === 'percent' ? inPercent : inPages,
    ratio: reached / pages,
    spoken: `${inPages}, ${inPercent}`,
  };
}

/** In pages, unless the reader chose otherwise. */
export async function getProgressMode(db: Db): Promise<ProgressMode> {
  return (await getSetting(db, 'progressMode')) === 'percent' ? 'percent' : 'pages';
}
