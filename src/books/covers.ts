import { Directory, File, Paths } from 'expo-file-system';

import type { Db } from '../shared/db';
import { getBook, isbnOf, listBooks, type Book } from './books';
import { findCover } from './lookup';

function coversDir(): Directory {
  return new Directory(Paths.document, 'covers');
}

/** The database keeps the file name only: the absolute path changes with each iOS update. */
export function coverUri(name: string): string {
  return new File(coversDir(), name).uri;
}

function removeFile(file: File): void {
  try {
    if (file.exists) file.delete();
  } catch {
    // Nothing more to do: a leftover file is only wasted space.
  }
}

export function deleteCover(name: string | null): void {
  if (name !== null) removeFile(new File(coversDir(), name));
}

/** Tells a running download that its file may have been deleted. */
let clears = 0;

export function clearCovers(): void {
  clears++;
  try {
    const dir = coversDir();
    if (dir.exists) dir.delete();
  } catch {
    // Same as above.
  }
}

const inFlight = new Map<string, Promise<boolean>>();

async function download(db: Db, book: Book, isbn: string): Promise<boolean> {
  // The caller's object may be stale: the database decides.
  const current = await db.getFirstAsync<{ cover: string | null }>(
    'SELECT cover FROM books WHERE id = ?', book.id,
  );
  if (current === null) return false;
  if (current.cover !== null) return true;
  const url = await findCover(isbn);
  if (url === null) return false;
  const name = `${book.id}.jpg`;
  const started = clears;
  let file: File | null = null;
  try {
    coversDir().create({ intermediates: true, idempotent: true });
    file = new File(coversDir(), name);
    await File.downloadFileAsync(url, file, { idempotent: true });
    const result = await db.runAsync('UPDATE books SET cover = ? WHERE id = ?', name, book.id);
    if (result.changes === 0 || clears !== started) {
      removeFile(file); // the book or the covers were deleted during the download
      await db.runAsync('UPDATE books SET cover = NULL WHERE id = ?', book.id);
      return false;
    }
    return true;
  } catch {
    if (file !== null) removeFile(file); // Android can leave a partial file
    return false;
  }
}

/**
 * True when an image is saved for the book (just now or already). Never rejects: offline or
 * missing image is not an error. Overlapping calls for one book share a single download.
 */
export function ensureCover(db: Db, book: Book): Promise<boolean> {
  const isbn = isbnOf(book.id);
  if (book.cover !== null || isbn === null) return Promise.resolve(false);
  const running = inFlight.get(book.id);
  if (running) return running;
  const task = download(db, book, isbn)
    .catch(() => false)
    .finally(() => inFlight.delete(book.id));
  inFlight.set(book.id, task);
  return task;
}

/**
 * After an import: forgets every cover, then downloads them again, one book at a time. Never
 * rejects. Stops if the database is closed or another import starts; opening a book catches up.
 */
export async function reloadCovers(db: Db): Promise<void> {
  clearCovers();
  const started = clears;
  try {
    await db.runAsync('UPDATE books SET cover = NULL'); // a download may have ended during the import
    for (const { id } of await listBooks(db)) {
      const book = await getBook(db, id); // it may have changed since
      if (clears !== started) return;
      if (book) await ensureCover(db, book);
    }
  } catch {
    // The books stay without a cover until they are opened.
  }
}
