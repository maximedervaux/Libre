import type { Db } from '../shared/db';
import { disk, File, folders, resetDisk } from '../test/memoryFileSystem';
import { openTestDb } from '../test/openTestDb';
import { addBook, getBook } from './books';
import { reloadCovers } from './covers';

jest.mock('expo-file-system', () => jest.requireActual<object>('../test/memoryFileSystem'));
jest.mock('./lookup', () => ({ bnfCover: async () => undefined }));

const id = '9782070360024';
const second = '9782070368228';
const third = '9782266320481'; // added last: it goes first
const covers = 'file:///document/covers';
const download = File.downloadFileAsync;
const pause = jest.fn(async (_ms: number) => undefined);
let db: Db;

const coverOf = async (bookId: string) => (await getBook(db, bookId))?.cover;
const downloaded = () => download.mock.calls.map(([url]) => /isbn\/(\d+)/.exec(url)?.[1]);

beforeEach(async () => {
  resetDisk();
  folders.add(covers);
  pause.mockClear();
  download.mockImplementation(async (_url, file) => {
    disk.set(file.uri, 'downloaded');
  });
  db = await openTestDb();
  for (const [n, isbn] of [id, second, third].entries()) {
    await addBook(db, { title: 'T', author: '', genre: null, isbn }, new Date(2026, 11, 17 + n));
  }
});

test('import : les couvertures déjà téléchargées restent, seules les manquantes sont demandées', async () => {
  for (const name of [`${id}-web.jpg`, `${third}.jpg`, '9782070413119-web.jpg', 'notes.txt']) {
    disk.set(`${covers}/${name}`, 'old');
  }
  await reloadCovers(db, pause);
  expect(await coverOf(id)).toBe(`${id}-web.jpg`);
  expect(await coverOf(third)).toBe(`${third}.jpg`); // from an earlier version
  expect(await coverOf(second)).toBe(`${second}-web.jpg`);
  expect(downloaded()).toEqual([second]);
  expect(disk.get(`${covers}/${id}-web.jpg`)).toBe('old');
  expect([...disk.keys()].sort()).toEqual(
    [`${covers}/${id}-web.jpg`, `${covers}/${second}-web.jpg`, `${covers}/${third}.jpg`],
  ); // the book absent from the file loses its cover
});

test('un livre à la fois, une pause après chaque livre qui a demandé une image', async () => {
  disk.set(`${covers}/${second}-web.jpg`, 'old');
  let running = 0;
  let most = 0;
  download.mockImplementation(async (_url, file) => {
    most = Math.max(most, ++running);
    await Promise.resolve();
    running--;
    disk.set(file.uri, 'downloaded');
  });
  await reloadCovers(db, pause);
  expect(most).toBe(1);
  expect(downloaded()).toEqual([third, id]);
  expect(pause.mock.calls).toEqual([[3000]]); // between them, not after the last
});

test('malgré un échec, les suivants sont téléchargés', async () => {
  download.mockRejectedValueOnce(new Error('response has status: 404'));
  await reloadCovers(db, pause);
  expect(await coverOf(third)).toBeNull();
  expect(await coverOf(id)).toBe(`${id}-web.jpg`);
});

test.each([403, 429])('Open Library refuse (%i) : le reste attend l’ouverture des livres', async (status) => {
  download.mockRejectedValueOnce(new Error(`response has status: ${status}`));
  await reloadCovers(db, pause);
  expect(downloaded()).toEqual([third]);
  expect(await coverOf(id)).toBeNull();
});

test('un nouvel import arrête le précédent', async () => {
  pause.mockImplementationOnce(async () => {
    download.mockRejectedValue(new Error('offline'));
    await reloadCovers(db, async () => undefined);
  });
  await reloadCovers(db, pause);
  expect(downloaded()).toEqual([third, second, id]); // the first one does not ask again
});

test('base fermée : s’arrête sans erreur', async () => {
  const closed = { ...db, getAllAsync: () => Promise.reject(new Error('closed')) };
  await expect(reloadCovers(closed, pause)).resolves.toBeUndefined();
  expect(download).not.toHaveBeenCalled();
});
