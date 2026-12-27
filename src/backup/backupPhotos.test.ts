import { addBook } from '../books/books';
import type { Db } from '../shared/db';
import { disk, resetDisk } from '../test/memoryFileSystem';
import { openTestDb } from '../test/openTestDb';
import { addPhotos, isPhotoData } from './backupPhotos';
import { createBackup } from './createBackup';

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
