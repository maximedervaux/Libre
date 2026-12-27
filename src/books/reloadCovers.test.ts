import { addPhotos, writePhotos } from '../backup/backupPhotos';
import { createBackup } from '../backup/createBackup';
import { restoreBackup } from '../backup/restoreBackup';
import type { Db } from '../shared/db';
import { getSetting, setSetting } from '../shared/settings';
import { disk, File, folders, resetDisk } from '../test/memoryFileSystem';
import { openTestDb } from '../test/openTestDb';
import { addBook, getBook } from './books';
import { ensureCover } from './covers';
import { holdCovers, reloadCovers, resumeCovers } from './reloadCovers';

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

test('trop de demandes (429) : le reste attend le lancement suivant', async () => {
  download.mockRejectedValueOnce(new Error('response has status: 429'));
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

const pending = () => getSetting(db, 'coversAfter');

test('terminé : rien à reprendre au lancement', async () => {
  await reloadCovers(db, pause);
  expect(await pending()).toBeNull();
  download.mockClear();
  await db.runAsync('UPDATE books SET cover = NULL');
  await resumeCovers(db, pause);
  expect(download).not.toHaveBeenCalled();
});

test('app fermée en route : le lancement suivant reprend au livre d’après, sans redemander les absentes', async () => {
  download.mockRejectedValueOnce(new Error('response has status: 404'));
  // The app dies during the first pause: this run never goes on.
  void reloadCovers(db, () => new Promise(() => undefined));
  while ((await pending()) !== third) await new Promise((resolve) => setImmediate(resolve));
  await resumeCovers(db, pause);
  expect(downloaded()).toEqual([third, second, id]);
  expect(await pending()).toBeNull();
});

test('refus du site : le lancement suivant redemande ce livre', async () => {
  download.mockRejectedValueOnce(new Error('status 429'));
  await reloadCovers(db, pause);
  expect(await pending()).toBe('');
  await resumeCovers(db, pause);
  expect(downloaded()).toEqual([third, third, second, id]);
});

test('hors ligne : s’arrête après trois livres, et reprend au premier des trois', async () => {
  const fourth = '9782070413119';
  await addBook(db, { title: 'T', author: '', genre: null, isbn: fourth }, new Date(2026, 11, 1));
  download.mockRejectedValue(new Error('Unable to resolve host'));
  await reloadCovers(db, pause);
  expect(downloaded()).toEqual([third, second, id]);
  expect(await pending()).toBe('');
});

test('livre du repère supprimé : reprend du début, les couvertures présentes ne sont pas redemandées', async () => {
  disk.set(`${covers}/${third}-web.jpg`, 'old');
  await setSetting(db, 'coversAfter', '9782070413119');
  await resumeCovers(db, pause);
  expect(downloaded()).toEqual([second, id]);
});

test('un import lancé pendant la reprise la remplace', async () => {
  await setSetting(db, 'coversAfter', third);
  const resumed = resumeCovers(db, pause);
  await reloadCovers(db, pause);
  await resumed;
  expect(downloaded().sort()).toEqual([id, second, third].sort());
  expect(await pending()).toBeNull();
});

test('import qui ajoute : couvertures et photos des livres déjà là restent', async () => {
  const photo = `file:///document/photos/${second}.1700000000000.jpg`;
  folders.add('file:///document/photos');
  disk.set(photo, 'photo');
  disk.set(`${covers}/${id}-web.jpg`, 'old');
  await db.runAsync('UPDATE books SET cover = ? WHERE id = ?', `${id}-web.jpg`, id);
  await db.runAsync('UPDATE books SET cover = ? WHERE id = ?', `photos/${second}.1700000000000.jpg`, second);
  await addBook(db, { title: 'Importé', author: '', genre: null, isbn: '9782070413119' }, new Date(2020, 1, 1));
  await reloadCovers(db, pause);
  expect(disk.get(photo)).toBe('photo');
  expect(disk.get(`${covers}/${id}-web.jpg`)).toBe('old');
  expect(await coverOf(second)).toBe(`photos/${second}.1700000000000.jpg`);
  expect(downloaded()).toEqual([third, '9782070413119']);
});

test('403 pour un seul livre : les suivants passent, et rien ne reste à reprendre', async () => {
  download.mockRejectedValueOnce(new Error('response has status: 403'));
  await reloadCovers(db, pause);
  expect(downloaded()).toEqual([third, second, id]);
  expect(await coverOf(id)).toBe(`${id}-web.jpg`);
  expect(await pending()).toBeNull();
});

test('403 pour le dernier livre : il n’est pas redemandé à chaque lancement', async () => {
  await setSetting(db, 'coversAfter', second);
  download.mockRejectedValueOnce(new Error('status 403'));
  await resumeCovers(db, pause);
  expect(downloaded()).toEqual([id]);
  expect(await pending()).toBeNull();
});

test('403 pour trois livres de suite : le site refuse tout, reprise au premier des trois', async () => {
  await addBook(db, { title: 'T', author: '', genre: null, isbn: '9782070413119' }, new Date(2026, 11, 1));
  download.mockRejectedValue(new Error('status 403'));
  await reloadCovers(db, pause);
  expect(downloaded()).toEqual([third, second, id]);
  expect(await pending()).toBe('');
});

/** The app again, on the same phone: its modules have forgotten the downloads under way. */
function relaunch() {
  let app: { covers: typeof import('./reloadCovers'); phone: typeof import('../test/memoryFileSystem') } | undefined;
  jest.isolateModules(() => {
    app = {
      covers: jest.requireActual('./reloadCovers'),
      phone: jest.requireMock('expo-file-system'),
    };
  });
  if (!app) throw new Error('not loaded');
  for (const [uri, content] of disk) app.phone.disk.set(uri, content);
  for (const uri of folders) app.phone.folders.add(uri);
  return app;
}
const ticks = async () => {
  for (let n = 0; n < 20; n++) await new Promise((resolve) => setImmediate(resolve));
};

test('app tuée pendant un téléchargement : l’image est redemandée, le morceau n’est jamais une couverture', async () => {
  let end = () => {};
  download.mockImplementationOnce(async (_url, file) => {
    disk.set(file.uri, 'partial');
    await new Promise<void>((resolve) => (end = resolve));
  });
  const killed = reloadCovers(db, pause);
  await ticks();
  expect([...disk.values()]).toEqual(['partial']);
  const { covers: app, phone } = relaunch();
  await app.resumeCovers(db, pause);
  expect(await coverOf(third)).toBe(`${third}-web.jpg`);
  expect([...phone.disk].sort()).toEqual(
    [id, second, third].map((bookId) => [`${covers}/${bookId}-web.jpg`, 'downloaded']).sort(),
  );
  end(); // for the next tests, which share the first app's modules
  await killed;
});

test('au lancement, un morceau abandonné est effacé, pas celui d’un téléchargement en cours', async () => {
  const abandoned = `file:///cache/covers/${second}.jpg`;
  folders.add('file:///cache/covers');
  disk.set(abandoned, 'partial');
  let finish = () => {};
  download.mockImplementationOnce(async (_url, file) => {
    disk.set(file.uri, 'downloaded');
    await new Promise<void>((resolve) => (finish = resolve));
  });
  const book = await getBook(db, id);
  if (!book) throw new Error('missing book');
  const opened = ensureCover(db, book);
  await ticks();
  await resumeCovers(db, pause); // no import to go on with
  expect(disk.has(abandoned)).toBe(false);
  finish();
  expect(await opened).toBe(true);
  expect([...disk.keys()]).toEqual([`${covers}/${id}-web.jpg`]);
});

test('import pendant un téléchargement qui échoue ensuite : la base ne désigne aucun fichier effacé', async () => {
  let fail = () => {};
  download.mockImplementationOnce(async (_url, file) => {
    disk.set(file.uri, 'partial');
    await new Promise<void>((resolve) => (fail = resolve));
    throw new Error('status 404');
  });
  const book = await getBook(db, third);
  if (!book) throw new Error('missing book');
  const opened = ensureCover(db, book);
  await ticks();
  const imported = reloadCovers(db, pause);
  await ticks();
  fail();
  expect(await opened).toBe(false);
  await imported;
  expect(await coverOf(third)).toBeNull();
  expect([...disk.keys()].sort()).toEqual([`${covers}/${id}-web.jpg`, `${covers}/${second}-web.jpg`]);
});

test('relier n’écrit que pour les livres sans couverture', async () => {
  for (const bookId of [id, second, third]) disk.set(`${covers}/${bookId}-web.jpg`, 'old');
  await db.runAsync('UPDATE books SET cover = ? WHERE id <> ?', 'autre.jpg', id);
  const runAsync = jest.spyOn(db, 'runAsync');
  await reloadCovers(db, pause);
  const updates = runAsync.mock.calls.filter(([sql]) => sql.startsWith('UPDATE books'));
  expect(updates).toHaveLength(1);
  expect(await coverOf(id)).toBe(`${id}-web.jpg`);
});

test('app tuée pendant un import, avant les couvertures : le lancement suivant relie chaque photo', async () => {
  const taken = [id, second, third].map((bookId, n) => ({ bookId, data: `/9j/AAA${n}` }));
  for (const { bookId, data } of taken) {
    disk.set(`file:///document/photos/${bookId}.1000.jpg`, data);
    await db.runAsync('UPDATE books SET cover = ? WHERE id = ?', `photos/${bookId}.1000.jpg`, bookId);
  }
  const { backup } = await addPhotos(db, await createBackup(db, new Date(2000)));
  await holdCovers(db);
  await restoreBackup(db, backup);
  expect(await writePhotos(backup, new Date(3000))).toBe(0);
  expect(await coverOf(id)).toBeNull();

  await resumeCovers(db, pause);
  for (const { bookId, data } of taken) {
    expect(await coverOf(bookId)).toBe(`photos/${bookId}.3000.jpg`);
    expect(disk.get(`file:///document/photos/${bookId}.3000.jpg`)).toBe(data);
  }
  expect(download).not.toHaveBeenCalled();
  expect(await pending()).toBeNull();
});

test('un import arrête la boucle en pause : ni couverture écrite, ni repère changé', async () => {
  let goOn = () => {};
  pause.mockImplementationOnce(() => new Promise((resolve) => (goOn = () => resolve(undefined))));
  const older = reloadCovers(db, pause);
  while ((await pending()) !== third) await new Promise((resolve) => setImmediate(resolve));
  await holdCovers(db);
  goOn();
  await older;
  expect(downloaded()).toEqual([third]);
  expect([await coverOf(second), await coverOf(id)]).toEqual([null, null]);
  expect(await pending()).toBe('');
});
