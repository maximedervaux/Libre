import { File } from 'expo-file-system';

import type { Db } from '../shared/db';
import { getBook, isbnOf, listBooks, savedCover, type Book } from './books';
import { coversDir, removeFile } from './coverFiles';
import { bnfCover } from './lookup';
import { coverUrl } from './openLibrary';
import { restorePhotos } from './photos';

/** "skipped" and "present" asked nothing of the web; "refused": a site said too many requests. */
type Outcome = 'skipped' | 'present' | 'saved' | 'missing' | 'refused';

/** expo-file-system rejects with "response has status: 403" (Android) or "status 403" (iOS). */
function isRefusal(error: unknown): boolean {
  return error instanceof Error && /status:? (403|429)\b/.test(error.message);
}

/** Downloads straight away: both sites answer a missing image with an error status. */
async function tryAddress(db: Db, book: Book, url: string): Promise<Outcome> {
  // A name only downloads use: a file saved by another part of the app is never touched.
  const name = `${book.id}-web.jpg`;
  let file: File | null = null;
  try {
    coversDir().create({ intermediates: true, idempotent: true });
    file = new File(coversDir(), name);
    await File.downloadFileAsync(url, file, { idempotent: true });
    const { changes } = await db.runAsync(
      'UPDATE books SET cover = ? WHERE id = ? AND cover IS NULL', name, book.id,
    );
    if (changes > 0) return 'saved';
    const current = await savedCover(db, book.id);
    if (current === name) return 'saved'; // an import linked the file meanwhile
    // Meanwhile the book was deleted, or got another cover, which stays.
    removeFile(file);
    return typeof current === 'string' ? 'saved' : 'missing';
  } catch (error) {
    if (file !== null) removeFile(file); // Android can leave a partial file
    return isRefusal(error) ? 'refused' : 'missing';
  }
}

/** The address already found, otherwise Open Library's, then the BnF's. */
async function download(db: Db, book: Book, isbn: string, found?: string): Promise<Outcome> {
  // The caller's object may be stale: the database decides.
  const current = await savedCover(db, book.id);
  if (current !== null) return current === undefined ? 'skipped' : 'present';
  if (found !== undefined) return tryAddress(db, book, found);
  const first = await tryAddress(db, book, coverUrl(isbn));
  if (first === 'saved') return first;
  const second = await bnfCover(isbn);
  const next = second === undefined ? 'missing' : await tryAddress(db, book, second);
  return next === 'missing' ? first : next;
}

const inFlight = new Map<string, Promise<Outcome>>();

function attempt(db: Db, book: Book, found?: string): Promise<Outcome> {
  const isbn = isbnOf(book.id);
  if (book.cover !== null || isbn === null) return Promise.resolve('skipped');
  const running = inFlight.get(book.id);
  if (running) return running;
  const task = download(db, book, isbn, found)
    .catch((): Outcome => 'missing')
    .finally(() => inFlight.delete(book.id));
  inFlight.set(book.id, task);
  return task;
}

/**
 * True when an image is saved for the book (just now or already). `found`: an address already
 * found, downloaded without searching again. Never rejects: offline or missing image is not an
 * error. Overlapping calls for one book share a single download.
 */
export async function ensureCover(db: Db, book: Book, found?: string): Promise<boolean> {
  const outcome = await attempt(db, book, found);
  return outcome === 'present' || outcome === 'saved';
}

const DOWNLOADED = /^(.+?)(?:-web)?\.jpg$/;

/** The books of the file keep the covers downloaded for them; the other files are deleted. */
async function relinkCovers(db: Db): Promise<void> {
  const dir = coversDir();
  if (!dir.exists) return;
  const books = await db.getAllAsync<{ id: string }>('SELECT id FROM books');
  const ids = new Set(books.map((book) => book.id));
  for (const entry of dir.list()) {
    if (!(entry instanceof File)) continue;
    const id = DOWNLOADED.exec(entry.name)?.[1];
    if (id === undefined || !ids.has(id)) removeFile(entry);
    else await db.runAsync('UPDATE books SET cover = ? WHERE id = ? AND cover IS NULL', entry.name, id);
  }
}

/** Open Library refuses more than about 100 covers in 5 minutes: one every 3 seconds. */
const PAUSE_MS = 3000;
let runs = 0;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * After an import: gives back the photos and the downloaded covers still on the phone, then
 * downloads the missing ones, one book at a time, pausing after each that asked the web. Never
 * rejects. Stops quietly when a site refuses, the database is closed or another import starts:
 * opening a book catches up.
 */
export async function reloadCovers(db: Db, pause = wait): Promise<void> {
  const run = ++runs;
  try {
    await restorePhotos(db);
    await relinkCovers(db);
    let asked = false;
    for (const { id } of await listBooks(db)) {
      if (asked) await pause(PAUSE_MS);
      const book = await getBook(db, id); // it may have changed since
      if (runs !== run) return;
      const outcome = book ? await attempt(db, book) : 'skipped';
      if (outcome === 'refused') return;
      asked = outcome === 'saved' || outcome === 'missing';
    }
  } catch {
    // The books stay without a cover until they are opened.
  }
}
