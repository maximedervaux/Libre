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

/** True when an image was just saved. Never rejects: offline or missing image is not an error. */
export async function ensureCover(db: Db, book: Book): Promise<boolean> {
  const isbn = isbnOf(book.id);
  if (book.cover !== null || isbn === null) return false;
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
