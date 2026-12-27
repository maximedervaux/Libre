import { File } from 'expo-file-system';
import { coverUri, isPhoto } from '../books/coverFiles';
import type { Db } from '../shared/db';
import type { Backup } from './createBackup';

/** Base64 characters kept for photos: about 30 MB of images. */
export const MAX_PHOTOS = 40_000_000;

/** A JPEG in base64, with no `data:` prefix: the signature, the alphabet, padding at the end only. */
export function isPhotoData(value: string): boolean {
  return value.startsWith('/9j/') && value.length % 4 === 0 && /^[A-Za-z0-9+/]*={0,2}$/.test(value);
}

/** The time in `photos/<id>.<ms>.jpg`: newer photos come first. */
function takenAt(cover: string): number {
  return Number(/\.(\d+)\.jpg$/.exec(cover)?.[1] ?? 0);
}

async function readPhoto(cover: string): Promise<string | null> {
  try {
    const data = await new File(coverUri(cover)).base64();
    return isPhotoData(data) ? data : null;
  } catch {
    return null;
  }
}

/**
 * Puts each photographed cover into the backup, newest first, until `limit` base64 characters.
 * `left` counts the photos that are too many or unreadable. Reads the files one by one, outside any transaction.
 */
export async function addPhotos(
  db: Db,
  backup: Backup,
  limit = MAX_PHOTOS,
): Promise<{ backup: Backup; left: number }> {
  const rows = await db.getAllAsync<{ id: string; cover: string | null }>('SELECT id, cover FROM books');
  const covers = new Map<string, string>();
  for (const { id, cover } of rows) if (cover !== null && isPhoto(cover)) covers.set(id, cover);

  const found = new Map<string, string>();
  let used = 0;
  let left = 0;
  const wanted = backup.books.flatMap(({ id }) => {
    const cover = covers.get(id);
    return cover === undefined ? [] : [{ id, cover }];
  });
  for (const { id, cover } of wanted.sort((a, b) => takenAt(b.cover) - takenAt(a.cover))) {
    const data = used >= limit ? null : await readPhoto(cover);
    if (data === null || used + data.length > limit) left += 1;
    else {
      found.set(id, data);
      used += data.length;
    }
  }
  const books = backup.books.map((book) => ({ ...book, photo: found.get(book.id) ?? null }));
  return { backup: { ...backup, books }, left };
}
