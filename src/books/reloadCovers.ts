import { File } from 'expo-file-system';

import type { Db } from '../shared/db';
import { getSetting, setSetting } from '../shared/settings';
import { getBook, listBooks } from './books';
import { coversDir, removeFile } from './coverFiles';
import { attempt, clearDrafts } from './covers';
import { restorePhotos } from './photos';

const DOWNLOADED = /^(.+?)(?:-web)?\.jpg$/;

/** The books of the library keep the covers downloaded for them; the other files are deleted. */
async function relinkCovers(db: Db): Promise<void> {
  const dir = coversDir();
  if (!dir.exists) return;
  const books = await db.getAllAsync<{ id: string; cover: string | null }>('SELECT id, cover FROM books');
  const covers = new Map(books.map((book) => [book.id, book.cover]));
  for (const entry of dir.list()) {
    if (!(entry instanceof File)) continue;
    const id = DOWNLOADED.exec(entry.name)?.[1];
    if (id === undefined || !covers.has(id)) removeFile(entry);
    else if (covers.get(id) === null) await db.runAsync('UPDATE books SET cover = ? WHERE id = ? AND cover IS NULL', entry.name, id);
  }
}

/** Open Library refuses more than about 100 covers in 5 minutes: one every 3 seconds. */
const PAUSE_MS = 3000;
/** This many books in a row without an answer, or forbidden: offline, or the site refuses them all. */
const STUCK = 3;
let runs = 0;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * One book at a time, from the one after `done`, pausing after each that asked the web. The
 * setting `coversAfter` follows, so that the next launch goes on from there; it goes away at the end.
 */
async function run(db: Db, done: string, pause: typeof wait): Promise<void> {
  const current = ++runs;
  try {
    await setSetting(db, 'coversAfter', done);
    await restorePhotos(db);
    await relinkCovers(db);
    const ids = (await listBooks(db)).map((book) => book.id);
    let asked = false;
    let failures = 0;
    let offline = false;
    // Not found, like at the start or when the book was deleted: from the first one.
    for (const id of ids.slice(ids.indexOf(done) + 1)) {
      if (asked) await pause(PAUSE_MS);
      if (runs !== current) return;
      const book = await getBook(db, id); // it may have changed since
      const outcome = book ? await attempt(db, book) : 'skipped';
      if (runs !== current || outcome === 'refused') return;
      asked = outcome !== 'skipped' && outcome !== 'present';
      if (!asked) continue;
      offline = outcome === 'unreachable';
      failures = offline || outcome === 'forbidden' ? failures + 1 : 0;
      if (failures === STUCK) return;
      if (failures === 0) await setSetting(db, 'coversAfter', id);
    }
    // A last book forbidden is not asked again at each launch: opening it does.
    if (runs === current && !offline) await setSetting(db, 'coversAfter', null);
  } catch {
    // The books stay without a cover until the next launch, or until they are opened.
  }
}

/**
 * Just before an import replaces the books: stops the loop still running, and leaves a mark so that
 * the next launch gives the covers back if the app is killed before `reloadCovers`.
 */
export async function holdCovers(db: Db): Promise<void> {
  runs++;
  await setSetting(db, 'coversAfter', '');
}

/**
 * After an import: gives back the photos and the downloaded covers still on the phone, then
 * downloads the missing ones. Never rejects. Stops quietly when a site refuses, the phone is
 * offline, the database is closed or another import starts.
 */
export function reloadCovers(db: Db, pause = wait): Promise<void> {
  return run(db, '', pause);
}

/** At launch: clears the cut downloads, goes on with what an import left. Asks nothing of the web otherwise. Never rejects. */
export async function resumeCovers(db: Db, pause = wait): Promise<void> {
  clearDrafts();
  const started = runs;
  const done = await getSetting(db, 'coversAfter').catch(() => null);
  // An import may have started meanwhile: it goes through all the books.
  if (done !== null && runs === started) await run(db, done, pause);
}
