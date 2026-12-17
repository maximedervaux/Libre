import { Directory, File, Paths } from 'expo-file-system';

import type { Db } from '../shared/db';
import { isbnOf, type Book } from './books';
import { coverUrl } from './openLibrary';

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

export function clearCovers(): void {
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
  const name = `${book.id}.jpg`;
  let file: File | null = null;
  try {
    coversDir().create({ intermediates: true, idempotent: true });
    file = new File(coversDir(), name);
    await File.downloadFileAsync(coverUrl(isbn), file, { idempotent: true });
    const result = await db.runAsync('UPDATE books SET cover = ? WHERE id = ?', name, book.id);
    if (result.changes === 0) {
      removeFile(file); // the book was deleted during the download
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
