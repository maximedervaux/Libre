import { File } from 'expo-file-system';
import type { Db } from '../shared/db';
import { savedCover } from './books';
import { deleteCover, isPhoto, photoName, photosDir, removeFile } from './coverFiles';
import { draftFile } from './photoDraft';

const PHOTO_FILE = /^(.+)\.(\d+)\.jpg$/;

/**
 * Makes the draft the book's cover. The previous cover's file is deleted once the database points
 * to the new one. False when the book no longer exists: the photo is deleted.
 */
export async function savePhoto(db: Db, id: string, draft: string, now: Date): Promise<boolean> {
  const fileName = `${id}.${now.getTime()}.jpg`;
  const dir = photosDir();
  dir.create({ intermediates: true, idempotent: true });
  const file = new File(dir, fileName);
  await draftFile(draft).move(file);
  const name = photoName(fileName);
  try {
    // Only if the cover is still the one read: a download may end in between.
    for (;;) {
      const previous = await savedCover(db, id);
      if (previous === undefined) {
        removeFile(file);
        return false;
      }
      const { changes } = await db.runAsync(
        'UPDATE books SET cover = ? WHERE id = ? AND cover IS ?', name, id, previous,
      );
      if (changes > 0) {
        if (previous !== name) deleteCover(previous);
        return true;
      }
    }
  } catch (error) {
    removeFile(file);
    throw error;
  }
}

/** Back to no cover, which a download may then fill. Only a photo is removed. */
export async function removePhoto(db: Db, id: string): Promise<void> {
  const cover = await savedCover(db, id);
  if (cover === undefined || !isPhoto(cover)) return;
  const { changes } = await db.runAsync('UPDATE books SET cover = NULL WHERE id = ? AND cover = ?', id, cover);
  if (changes > 0) deleteCover(cover);
}

/**
 * After an import on the same phone: each book of the file gets its latest photo back. Older
 * photos are deleted; those of books not in the file stay, for a later import. Never rejects.
 */
export async function restorePhotos(db: Db): Promise<void> {
  try {
    const dir = photosDir();
    if (!dir.exists) return;
    const latest = new Map<string, { file: File; time: number }>();
    const stale: File[] = [];
    for (const entry of dir.list()) {
      if (!(entry instanceof File)) continue;
      const match = PHOTO_FILE.exec(entry.name);
      const time = Number(match?.[2]);
      const id = match?.[1];
      const kept = id === undefined ? undefined : latest.get(id);
      if (id === undefined || (kept && kept.time >= time)) {
        stale.push(entry);
        continue;
      }
      if (kept) stale.push(kept.file);
      latest.set(id, { file: entry, time });
    }
    const books = await db.getAllAsync<{ id: string }>('SELECT id FROM books');
    const ids = new Set(books.map((book) => book.id));
    for (const [id, { file }] of latest) {
      if (ids.has(id)) await db.runAsync('UPDATE books SET cover = ? WHERE id = ?', photoName(file.name), id);
    }
    stale.forEach(removeFile);
  } catch {
    // The books stay without their photo; a download may give them a cover.
  }
}
