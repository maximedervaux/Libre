import { isPageCount } from '../books/bookValues';
import type { Book } from '../books/books';
import type { Db } from '../shared/db';
import { getSetting } from '../shared/settings';

/** `pages` is null when the book has no number of pages. */
export type ReadingProgress = { page: number; pages: number | null };

export type ProgressMode = 'pages' | 'percent';

export const INVALID_PAGE = 'Cette page n’est pas valide.';

/** What the reader typed: null when left empty, undefined when it is not a page. */
export function parsePage(text: string): number | null | undefined {
  const typed = text.trim();
  if (typed === '') return null;
  const page = /^\d+$/.test(typed) ? Number(typed) : null;
  return isPageCount(page) ? page : undefined;
}

/** Null forgets the page, and when it was set. */
export async function setCurrentPage(db: Db, bookId: string, page: number | null, now: Date): Promise<void> {
  const { changes } = await db.runAsync(
    'UPDATE books SET currentPage = ?, pageAt = ? WHERE id = ?',
    page, page === null ? null : now.toISOString(), bookId,
  );
  if (changes === 0) throw new Error('Ce livre n’existe plus.');
}

/** Null without a page. */
export function progressOf({ currentPage, pages }: Pick<Book, 'currentPage' | 'pages'>): ReadingProgress | null {
  return currentPage === null ? null : { page: currentPage, pages };
}

/** `ratio` goes from 0 to 1, null without a total. `spoken` is for the screen reader. */
export function formatProgress(
  { page, pages }: ReadingProgress,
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

/** What the screen shows, or null without a page. `ratio` is null without a total: no bar then. */
export function progressView(progress: ReadingProgress | null) {
  if (progress === null) return null;
  const { text: inPages, ratio, spoken } = formatProgress(progress, 'pages');
  // The number and its sign never go on two lines.
  const inPercent = formatProgress(progress, 'percent').text.replace(' %', '\u00A0%');
  // The page alone, beside the progress: beyond the end, it counts as the last one there too.
  const { page, pages } = progress;
  const place = `Page ${ratio === null || pages === null ? page : Math.min(page, pages)}`;
  return { place, inPages, inPercent, ratio, spoken };
}

/** In pages, unless the reader chose otherwise. */
export async function getProgressMode(db: Db): Promise<ProgressMode> {
  return (await getSetting(db, 'progressMode')) === 'percent' ? 'percent' : 'pages';
}
