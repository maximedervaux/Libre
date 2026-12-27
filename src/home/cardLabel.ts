import { progressView } from '../notes/progress';
import type { CurrentBook } from './activity';

/** The whole summary of a card is one button: its label replaces every text inside. */
export function cardLabel({ book, progress }: CurrentBook, position: string | null) {
  const parts = [book.title, book.author, progressView(progress)?.spoken ?? '', position ?? ''];
  return parts.filter((part) => part !== '').join(', ');
}
