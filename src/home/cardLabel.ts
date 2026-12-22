import { formatPlace } from '../notes/notes';
import { progressView } from '../notes/progress';
import type { CurrentBook } from './activity';

/** The whole summary of a card is one button: its label replaces every text inside. */
export function cardLabel({ book, bookmark, progress }: CurrentBook, position: string | null) {
  const parts = [book.title, book.author];
  if (bookmark) {
    const spoken = progressView(progress)?.spoken ?? '';
    // « Page 142 sur 380 » already says « Page 142 »: only the chapter is left to say.
    const samePage = bookmark.page !== null && spoken.startsWith(`Page ${bookmark.page} `);
    const place = formatPlace(samePage ? { ...bookmark, page: null } : bookmark);
    parts.push(`Repère : ${[place, spoken].filter((part) => part !== '').join(', ')}`, bookmark.text);
  }
  return [...parts, position ?? ''].filter((part) => part !== '').join(', ');
}
