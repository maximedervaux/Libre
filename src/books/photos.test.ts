import { createBackup } from '../backup/createBackup';
import { restoreBackup } from '../backup/restoreBackup';
import type { Db } from '../shared/db';
import { disk, File, resetDisk } from '../test/memoryFileSystem';
import { openTestDb } from '../test/openTestDb';
import { addBook, deleteBook, getBook } from './books';
import { coverUri, deleteCover } from './coverFiles';
import { ensureCover } from './covers';
import { reloadCovers } from './reloadCovers';
import { removePhoto, restorePhotos, savePhoto } from './photos';

jest.mock('expo-file-system', () => jest.requireActual<object>('../test/memoryFileSystem'));
jest.mock('./lookup', () => ({ bnfCover: async () => undefined }));

const id = '9782070360024';
const other = '9782070368228';
const draftUri = (name: string) => `file:///cache/photos/${name}`;
const photoUri = (name: string) => `file:///document/photos/${name}`;
const noPause = async () => undefined;
let db: Db;

const coverOf = async (bookId: string) => (await getBook(db, bookId))!.cover;

function draft(name = 'draft.1.jpg') {
  disk.set(draftUri(name), 'photo');
  return name;
}

beforeEach(async () => {
  resetDisk();
  db = await openTestDb();
  for (const isbn of [id, other]) {
    await addBook(db, { title: 'T', author: '', genre: null, isbn }, new Date('2026-12-17T10:00:00Z'));
  }
});

test('la photo quitte le cache pour son dossier, nommée par le livre et l’heure', async () => {
  expect(await savePhoto(db, id, draft(), new Date(1000))).toBe(true);
  expect(await coverOf(id)).toBe(`photos/${id}.1000.jpg`);
  expect(coverUri(`photos/${id}.1000.jpg`)).toBe(photoUri(`${id}.1000.jpg`));
  expect([...disk.keys()]).toEqual([photoUri(`${id}.1000.jpg`)]);
});

test('une nouvelle photo remplace l’ancienne, dont le fichier est effacé', async () => {
  await savePhoto(db, id, draft('draft.1.jpg'), new Date(1000));
  await savePhoto(db, id, draft('draft.2.jpg'), new Date(2000));
  expect(await coverOf(id)).toBe(`photos/${id}.2000.jpg`);
  expect([...disk.keys()]).toEqual([photoUri(`${id}.2000.jpg`)]);
});

test('une photo remplace une couverture téléchargée, effacée ensuite', async () => {
  await ensureCover(db, (await getBook(db, id))!);
  expect(await coverOf(id)).toBe(`${id}-web.jpg`);
  await savePhoto(db, id, draft(), new Date(1000));
  expect([...disk.keys()]).toEqual([photoUri(`${id}.1000.jpg`)]);
});

test('enregistrement impossible : la photo déplacée est effacée', async () => {
  jest.spyOn(db, 'runAsync').mockRejectedValueOnce(new Error('locked'));
  await expect(savePhoto(db, id, draft(), new Date(1000))).rejects.toThrow('locked');
  expect(disk.size).toBe(0);
  expect(await coverOf(id)).toBeNull();
});

test('deux photos à la même milliseconde : la seconde n’efface pas son propre fichier', async () => {
  await savePhoto(db, id, draft('draft.1.jpg'), new Date(1000));
  await savePhoto(db, id, draft('draft.2.jpg'), new Date(1000));
  expect([...disk.keys()]).toEqual([photoUri(`${id}.1000.jpg`)]);
});

test('livre supprimé entre-temps : aucune photo ne reste', async () => {
  await deleteBook(db, id);
  expect(await savePhoto(db, id, draft(), new Date(1000))).toBe(false);
  expect(disk.size).toBe(0);
});

test('une photo n’est jamais remplacée par un téléchargement', async () => {
  await savePhoto(db, id, draft(), new Date(1000));
  expect(await ensureCover(db, (await getBook(db, id))!)).toBe(false);
  expect(File.downloadFileAsync).not.toHaveBeenCalled();
  expect(await coverOf(id)).toBe(`photos/${id}.1000.jpg`);
});

test('supprimer le livre efface sa photo', async () => {
  await savePhoto(db, id, draft(), new Date(1000));
  deleteCover(await coverOf(id));
  expect(disk.size).toBe(0);
});

test('import sur le même téléphone : chaque livre du fichier retrouve sa dernière photo', async () => {
  await savePhoto(db, id, draft(), new Date(1000));
  disk.set(photoUri(`${id}.500.jpg`), 'older'); // left by an earlier failure
  const backup = await createBackup(db, new Date());
  await restoreBackup(db, backup);
  expect(await coverOf(id)).toBeNull();

  await reloadCovers(db, noPause);
  expect(await coverOf(id)).toBe(`photos/${id}.1000.jpg`);
  expect(await coverOf(other)).toBe(`${other}-web.jpg`);
  const downloaded = File.downloadFileAsync.mock.calls.map(([url]) => url);
  expect(downloaded).toEqual([`https://covers.openlibrary.org/b/isbn/${other}-L.jpg?default=false`]);
  expect([...disk.keys()].sort()).toEqual([`file:///document/covers/${other}-web.jpg`, photoUri(`${id}.1000.jpg`)]);
});

test('la photo d’un livre absent du fichier reste, et revient avec un import qui le contient', async () => {
  await savePhoto(db, id, draft(), new Date(1000));
  const withBook = await createBackup(db, new Date());
  await deleteBook(db, id); // in the database only: the file stays, as after an import without it
  await restoreBackup(db, await createBackup(db, new Date()));
  await reloadCovers(db, noPause);
  expect(disk.has(photoUri(`${id}.1000.jpg`))).toBe(true);

  await restoreBackup(db, withBook);
  await reloadCovers(db, noPause);
  expect(await coverOf(id)).toBe(`photos/${id}.1000.jpg`);
});

test('import d’un autre téléphone : sans photo, la couverture est retéléchargée', async () => {
  await restoreBackup(db, await createBackup(db, new Date()));
  await reloadCovers(db, noPause);
  expect(await coverOf(id)).toBe(`${id}-web.jpg`);
});

test('sans dossier de photos, rien à rendre et rien ne casse', async () => {
  await expect(restorePhotos(db)).resolves.toBeUndefined();
});

test('revenir à la couverture trouvée : la photo est effacée, le téléchargement reprend', async () => {
  await savePhoto(db, id, draft(), new Date(1000));
  await removePhoto(db, id);
  expect(await coverOf(id)).toBeNull();
  expect(disk.size).toBe(0);
  expect(await ensureCover(db, (await getBook(db, id))!)).toBe(true);
  expect(await coverOf(id)).toBe(`${id}-web.jpg`);
});

test('retirer la photo d’un livre qui n’en a pas ne touche pas à sa couverture', async () => {
  await ensureCover(db, (await getBook(db, id))!);
  await removePhoto(db, id);
  expect(await coverOf(id)).toBe(`${id}-web.jpg`);
  expect(disk.size).toBe(1);
});
