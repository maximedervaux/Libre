import { File } from 'expo-file-system';
import { coverUri, isPhoto, photosDir, removeFile } from '../books/coverFiles';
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

/** Files of `photos/` that belong to one book: `<id>.<ms>.jpg`. */
function photosOf(files: File[], id: string): File[] {
  return files.filter((file) => file.name.startsWith(`${id}.`) && /^\d+\.jpg$/.test(file.name.slice(id.length + 1)));
}

/**
 * Writes each photo of an imported file as `photos/<id>.<now in ms>.jpg`. Once a photo is
 * written, the book's other photos go: the file's wins even over one dated after `now`. A failed
 * write leaves no partial file and keeps the old photo. Returns the failures, never throws.
 */
export async function writePhotos(backup: Backup, now: Date): Promise<number> {
  const wanted = backup.books.flatMap(({ id, photo }) => (photo === null ? [] : [{ id, photo }]));
  let failures = 0;
  try {
    const dir = photosDir();
    dir.create({ intermediates: true, idempotent: true });
    const existing = dir.list().filter((entry) => entry instanceof File);
    for (const { id, photo } of wanted) {
      const file = new File(dir, `${id}.${now.getTime()}.jpg`);
      try {
        await file.write(photo, { encoding: 'base64' });
      } catch {
        removeFile(file);
        failures += 1;
        continue;
      }
      photosOf(existing, id).filter((old) => old.uri !== file.uri).forEach(removeFile);
    }
  } catch {
    return wanted.length;
  }
  return failures;
}
