import { File } from 'expo-file-system';
import { addBook } from '../books/books';
import { restorePhotos } from '../books/photos';
import type { Db } from '../shared/db';
import { disk, resetDisk } from '../test/memoryFileSystem';
import { openTestDb } from '../test/openTestDb';
import { addPhotos, isPhotoData, writePhotos } from './backupPhotos';
import { type Backup, createBackup } from './createBackup';
import { parseBackup } from './parseBackup';
import { restoreBackup } from './restoreBackup';

jest.mock('expo-file-system', () => jest.requireActual<object>('../test/memoryFileSystem'));

const now = new Date('2026-12-17T10:00:00Z');
const photos = 'file:///document/photos';

let db: Db;
beforeEach(async () => {
  resetDisk();
  db = await openTestDb();
});

async function bookWithCover(title: string, cover: string | null) {
  const { id } = await addBook(db, { title, author: '', genre: null, isbn: '' }, now);
  await db.runAsync('UPDATE books SET cover = ? WHERE id = ?', cover, id);
  return id;
}

const photosOf = (backup: Awaited<ReturnType<typeof addPhotos>>['backup']) =>
  Object.fromEntries(backup.books.map((book) => [book.title, book.photo]));

test('createBackup rend photo: null partout', async () => {
  await bookWithCover('A', 'photos/x.1.jpg');
  const backup = await createBackup(db, now);
  expect(backup.books.map((book) => book.photo)).toEqual([null]);
});

test('une photo devient sa valeur base64 ; téléchargée ou absente, null sans compter', async () => {
  await bookWithCover('Photo', 'photos/a.100.jpg');
  await bookWithCover('Web', 'a-web.jpg');
  await bookWithCover('Rien', null);
  disk.set(`${photos}/a.100.jpg`, '/9j/AAAA');
  const { backup, left } = await addPhotos(db, await createBackup(db, now));
  expect(photosOf(backup)).toEqual({ Photo: '/9j/AAAA', Web: null, Rien: null });
  expect(left).toBe(0);
});

test('au-delà de la limite : les plus récentes d’abord, les autres comptent', async () => {
  await bookWithCover('Vieille', 'photos/a.100.jpg');
  await bookWithCover('Récente', 'photos/b.300.jpg');
  await bookWithCover('Milieu', 'photos/c.200.jpg');
  for (const name of ['a.100', 'b.300', 'c.200']) disk.set(`${photos}/${name}.jpg`, '/9j/AAAA');
  const { backup, left } = await addPhotos(db, await createBackup(db, now), 16);
  expect(photosOf(backup)).toEqual({ Vieille: null, Récente: '/9j/AAAA', Milieu: '/9j/AAAA' });
  expect(left).toBe(1);
});

test('un fichier absent du disque : null, compté, sans lever', async () => {
  await bookWithCover('Perdue', 'photos/a.100.jpg');
  const { backup, left } = await addPhotos(db, await createBackup(db, now));
  expect(photosOf(backup)).toEqual({ Perdue: null });
  expect(left).toBe(1);
});

test('le livre supprimé entre-temps ou sans couverture en base n’ajoute rien', async () => {
  await bookWithCover('A', null);
  const { left } = await addPhotos(db, await createBackup(db, now));
  expect(left).toBe(0);
});

describe('isPhotoData', () => {
  test.each(['/9j/AAAA', '/9j/AAA=', '/9j/AA==', '/9j/'])('accepte %s', (value) =>
    expect(isPhotoData(value)).toBe(true));
  test.each(['', '<svg>', 'iVBORw0K', '/9j/AAA', '/9j/AA=A', '/9j/AA===', '/9j/AA A', 'data:image/jpeg;base64,/9j/AAAA'])(
    'refuse %j', (value) => expect(isPhotoData(value)).toBe(false));
  test('une chaîne de plusieurs Mo, sans dépassement de pile', () => {
    expect(isPhotoData(`/9j/${'A'.repeat(8_000_000)}`)).toBe(true);
    expect(isPhotoData(`/9j/${'A'.repeat(8_000_000)}!AAA`)).toBe(false);
  });
});

describe('writePhotos', () => {
  afterEach(() => jest.restoreAllMocks());
  const later = new Date('2026-12-27T10:00:00Z');
  const backupOf = (byId: Record<string, string | null>): Backup => ({
    app: 'libre',
    version: 5,
    exportedAt: now.toISOString(),
    books: Object.entries(byId).map(([id, photo]) => ({
      id, title: id, author: '', genre: null, status: 'toRead', addedAt: now.toISOString(), finishedAt: null,
      overallRank: null, genreRank: null, rankedAt: null, pages: null, currentPage: null, pageAt: null, photo, readings: [], notes: [],
    })),
  });

  test('aller-retour : la photo exportée revient sur le livre, au contenu identique', async () => {
    const id = await bookWithCover('Photo', 'photos/a.100.jpg');
    const original = await createBackup(db, now);
    disk.set(`${photos}/a.100.jpg`, '/9j/AAAA');
    const { backup } = await addPhotos(db, original);
    const restored = parseBackup(JSON.stringify(backup));
    await restoreBackup(db, restored);
    resetDisk();
    expect(await writePhotos(restored, later)).toBe(0);
    await restorePhotos(db);
    const { cover } = (await db.getFirstAsync<{ cover: string | null }>('SELECT cover FROM books WHERE id = ?', id)) ?? {};
    expect(cover).toBe(`photos/${id}.${later.getTime()}.jpg`);
    expect(disk.get(`${photos}/${id}.${later.getTime()}.jpg`)).toBe('/9j/AAAA');
  });

  test('la photo du fichier gagne sur une photo plus ancienne, qui est effacée', async () => {
    disk.set(`${photos}/b1.100.jpg`, '/9j/OLD1');
    expect(await writePhotos(backupOf({ b1: '/9j/NEW1' }), later)).toBe(0);
    expect([...disk.keys()]).toEqual([`${photos}/b1.${later.getTime()}.jpg`]);
  });

  test('elle gagne aussi sur une photo du téléphone datée après l’import (horloge reculée)', async () => {
    const future = later.getTime() + 5000;
    disk.set(`${photos}/b1.${future}.jpg`, '/9j/OLD1');
    expect(await writePhotos(backupOf({ b1: '/9j/NEW1' }), later)).toBe(0);
    expect([...disk.keys()]).toEqual([`${photos}/b1.${later.getTime()}.jpg`]);
    expect(disk.get(`${photos}/b1.${later.getTime()}.jpg`)).toBe('/9j/NEW1');
  });

  test('livre sans photo dans le fichier : celle du téléphone reste', async () => {
    disk.set(`${photos}/b1.100.jpg`, '/9j/OLD1');
    expect(await writePhotos(backupOf({ b1: null }), later)).toBe(0);
    expect([...disk.keys()]).toEqual([`${photos}/b1.100.jpg`]);
  });

  test('une écriture qui échoue : rendue, les autres écrites, rien de partiel, l’ancienne gardée', async () => {
    jest.spyOn(File.prototype, 'write').mockImplementation(function (this: File, text) {
      disk.set(this.uri, typeof text === 'string' ? text : '');
      return this.name.startsWith('b2.') ? Promise.reject(new Error('disque plein')) : Promise.resolve();
    });
    disk.set(`${photos}/b2.100.jpg`, '/9j/OLD2');
    const failed = await writePhotos(backupOf({ b1: '/9j/NEW1', b2: '/9j/NEW2', b3: '/9j/NEW3' }), later);
    expect(failed).toBe(1);
    expect([...disk.keys()].sort()).toEqual([
      `${photos}/b1.${later.getTime()}.jpg`,
      `${photos}/b2.100.jpg`,
      `${photos}/b3.${later.getTime()}.jpg`,
    ]);
    jest.restoreAllMocks();
  });

  test('photos/ ne contient jamais une photo incomplète : brouillon ailleurs, puis déplacé', async () => {
    const written: string[] = [];
    jest.spyOn(File.prototype, 'write').mockImplementation(async function (this: File, text) {
      written.push(this.uri);
      disk.set(this.uri, 'partiel');
      await Promise.resolve();
      expect([...disk.keys()].filter((uri) => uri.startsWith(`${photos}/`))).toEqual([`${photos}/b1.100.jpg`]);
      disk.set(this.uri, typeof text === 'string' ? text : '');
    });
    disk.set(`${photos}/b1.100.jpg`, '/9j/OLD1');
    expect(await writePhotos(backupOf({ b1: '/9j/NEW1' }), later)).toBe(0);
    jest.restoreAllMocks();
    expect(written).toHaveLength(1);
    expect(written[0]).toMatch(/^file:\/\/\/cache\/(?!photos\/|covers\/)/); // the other drafts' folders
    expect([...disk]).toEqual([[`${photos}/b1.${later.getTime()}.jpg`, '/9j/NEW1']]);
  });

  test('un déplacement qui échoue ne laisse ni brouillon ni morceau, et garde l’ancienne photo', async () => {
    jest.spyOn(File.prototype, 'move').mockImplementation(async (to) => {
      disk.set(to.uri, 'partiel');
      throw new Error('disque plein');
    });
    disk.set(`${photos}/b1.100.jpg`, '/9j/OLD1');
    expect(await writePhotos(backupOf({ b1: '/9j/NEW1' }), later)).toBe(1);
    jest.restoreAllMocks();
    expect([...disk]).toEqual([[`${photos}/b1.100.jpg`, '/9j/OLD1']]);
  });

  test('app tuée pendant l’écriture : le brouillon abandonné part à l’import suivant', async () => {
    jest.spyOn(File.prototype, 'write').mockImplementationOnce(function (this: File) {
      disk.set(this.uri, 'partiel');
      return new Promise(() => undefined);
    });
    disk.set(`${photos}/b1.100.jpg`, '/9j/OLD1');
    void writePhotos(backupOf({ b1: '/9j/NEW1' }), later);
    await new Promise((resolve) => setImmediate(resolve));
    jest.restoreAllMocks();
    expect([...disk.keys()].filter((uri) => uri.startsWith(`${photos}/`))).toEqual([`${photos}/b1.100.jpg`]);
    expect(await writePhotos(backupOf({ b2: '/9j/NEW2' }), later)).toBe(0);
    expect([...disk.keys()].sort()).toEqual([`${photos}/b1.100.jpg`, `${photos}/b2.${later.getTime()}.jpg`]);
  });
});
