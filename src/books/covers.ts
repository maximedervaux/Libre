import { Directory, File, Paths } from 'expo-file-system';

import type { Db } from '../shared/db';
import { isbnOf, savedCover, type Book } from './books';
import { coversDir, removeFile } from './coverFiles';
import { bnfCover } from './lookup';
import { coverUrl } from './openLibrary';

/**
 * "skipped" and "present" asked nothing of the web; "forbidden" (403): a site refuses this image, or
 * everything; "refused" (429): too many requests; "unreachable": no answer, most often offline.
 */
export type Outcome =
  | 'skipped' | 'present' | 'saved' | 'missing' | 'unreachable' | 'forbidden' | 'refused';

/** expo-file-system rejects with "response has status: 403" (Android) or "status 403" (iOS). */
function failureOf(error: unknown): Outcome {
  const status = error instanceof Error ? /status:? (\d{3})\b/.exec(error.message)?.[1] : undefined;
  if (status === undefined) return 'unreachable';
  if (status === '429') return 'refused';
  return status === '403' ? 'forbidden' : 'missing';
}

const FAILURES: readonly Outcome[] = ['missing', 'unreachable', 'forbidden', 'refused'];
/** The one that says most about asking again: a site's refusal is not hidden by the other's silence. */
const worst = (a: Outcome, b: Outcome) => (FAILURES.indexOf(b) > FAILURES.indexOf(a) ? b : a);

/** Images being downloaded, `<id>.jpg`: Android writes them bit by bit, and the app can be killed. */
const draftsDir = () => new Directory(Paths.cache, 'covers');

/** Downloads straight away: both sites answer a missing image with an error status. */
async function tryAddress(db: Db, book: Book, url: string): Promise<Outcome> {
  const draft = new File(draftsDir(), `${book.id}.jpg`);
  try {
    draftsDir().create({ intermediates: true, idempotent: true });
    await File.downloadFileAsync(url, draft, { idempotent: true });
    // A name only downloads use: a file saved by another part of the app is never touched.
    const name = `${book.id}-web.jpg`;
    const file = new File(coversDir(), name);
    coversDir().create({ intermediates: true, idempotent: true });
    await draft.move(file, { overwrite: true }); // complete: from now on an import may link it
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
    // `move` makes the draft the saved file, which the database may already name.
    removeFile(new File(draftsDir(), `${book.id}.jpg`));
    return failureOf(error);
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
  if (second === undefined) return first;
  const next = await tryAddress(db, book, second);
  return next === 'saved' ? next : worst(first, next);
}

const inFlight = new Map<string, Promise<Outcome>>();

/** The drafts of an app killed meanwhile, but not those being written now. Never throws. */
export function clearDrafts(): void {
  try {
    if (!draftsDir().exists) return;
    for (const entry of draftsDir().list()) {
      if (entry instanceof File && !inFlight.has(entry.name.replace(/\.jpg$/, ''))) removeFile(entry);
    }
  } catch {
    // Nothing more to do: a leftover file is only wasted space.
  }
}

export function attempt(db: Db, book: Book, found?: string): Promise<Outcome> {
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
