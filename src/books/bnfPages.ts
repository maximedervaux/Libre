import { isPageCount } from './bookValues';

/** Not paginated, or several volumes or parts, each with its own numbers. */
const UNSURE = /non paginé|\b(?:[2-9]|\d{2,})\s+(?:vol|tomes?|parties|fasc|cahiers)/i;

/** Numbers before "p.", but those of the plates ("p. de pl."). "[8] p." has no page number on it. */
const PAGES = /(\d[\d\s.,-]*)p(?:ages)?\b(?!\.*\s*de pl)/gi;

/**
 * The number of pages from what the BnF writes: « 380 p. », « XII-380 p. », « 1 vol. (380 p.) ».
 * Null rather than a guess: « 335-318 p. » is two books in one.
 */
export function pagesOf(extent: string): number | null {
  if (UNSURE.test(extent)) return null;
  const last = [...extent.matchAll(PAGES)].at(-1)?.[1]?.trim() ?? '';
  const pages = /^\d+$/.test(last) ? Number(last) : null;
  return isPageCount(pages) ? pages : null;
}
