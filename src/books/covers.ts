import { Directory, File, Paths } from 'expo-file-system';

import type { Db } from '../shared/db';
import { getBook, isbnOf, listBooks, type Book } from './books';
import { bnfSearches, findCover } from './lookup';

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

/** Undefined when the book no longer exists. */
async function savedCover(db: Db, id: string): Promise<string | null | undefined> {
  const row = await db.getFirstAsync<{ cover: string | null }>('SELECT cover FROM books WHERE id = ?', id);
  return row?.cover;
}

async function download(db: Db, book: Book, isbn: string): Promise<boolean> {
  // The caller's object may be stale: the database decides.
  const current = await savedCover(db, book.id);
  if (current !== null) return current !== undefined;
  const url = await findCover(isbn);
  if (url === null) return false;
  // A name only downloads use: a file saved by another part of the app is never touched.
  const name = `${book.id}-web.jpg`;
  const started = clears;
  let file: File | null = null;
  try {
    coversDir().create({ intermediates: true, idempotent: true });
    file = new File(coversDir(), name);
    await File.downloadFileAsync(url, file, { idempotent: true });
    const { changes } = await db.runAsync(
      'UPDATE books SET cover = ? WHERE id = ? AND cover IS NULL', name, book.id,
    );
    if (changes > 0 && clears === started) return true;
    // Meanwhile the book or the covers were deleted, or the book got another cover, which stays.
    removeFile(file);
    await db.runAsync('UPDATE books SET cover = NULL WHERE id = ? AND cover = ?', book.id, name);
    return typeof (await savedCover(db, book.id)) === 'string';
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

const BNF_PAUSE_MS = 1000;

/**
 * After an import: forgets every cover, then downloads them again, one book at a time, with a
 * pause after those that needed the BnF: it refuses too many requests in a row. Never rejects.
 * Stops if the database is closed or another import starts; opening a book catches up.
 */
export async function reloadCovers(db: Db): Promise<void> {
  clearCovers();
  const started = clears;
  try {
    await db.runAsync('UPDATE books SET cover = NULL'); // a download may have ended during the import
    let pause = false;
    for (const { id } of await listBooks(db)) {
      if (pause) await new Promise((resolve) => setTimeout(resolve, BNF_PAUSE_MS));
      const book = await getBook(db, id); // it may have changed since
      if (clears !== started) return;
      const before = bnfSearches();
      if (book) await ensureCover(db, book);
      pause = bnfSearches() !== before;
    }
  } catch {
    // The books stay without a cover until they are opened.
  }
}
