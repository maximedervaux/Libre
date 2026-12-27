import { getBook } from '../books/books';
import type { Db } from '../shared/db';
import { elapsed, sessionMinutes, type Timer } from './timer';

/** What the end of session screen shows. Null without a session. */
export async function loadSession(db: Db, timer: Timer | null, now: Date) {
  const book = timer && (await getBook(db, timer.bookId));
  return (
    book && {
      bookId: book.id,
      title: book.title,
      currentPage: book.currentPage,
      measured: sessionMinutes(elapsed(timer, now)),
      startedAt: timer.startedAt,
    }
  );
}
