import { type Book, getBook } from '../books/books';
import type { Db } from '../shared/db';
import { elapsed, sessionMinutes, type Timer } from './timer';

/** Where the reader was: beyond the end counts as the last page, a finished book has nowhere left. */
function pageBefore({ status, currentPage, pages }: Book): number | null {
  if (status === 'finished' || currentPage === null) return null;
  return Math.min(currentPage, pages ?? currentPage);
}

/** What the end of session screen shows. Null without a session. */
export async function loadSession(db: Db, timer: Timer | null, now: Date) {
  const book = timer && (await getBook(db, timer.bookId));
  return (
    book && {
      bookId: book.id,
      title: book.title,
      currentPage: pageBefore(book),
      measured: sessionMinutes(elapsed(timer, now)),
      startedAt: timer.startedAt,
    }
  );
}
