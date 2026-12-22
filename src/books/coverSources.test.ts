import type { Db } from '../shared/db';
import { disk, File, resetDisk } from '../test/memoryFileSystem';
import { openTestDb } from '../test/openTestDb';
import { addBook, getBook } from './books';
import { ensureCover } from './covers';

jest.mock('expo-file-system', () => jest.requireActual<object>('../test/memoryFileSystem'));
const mockBnfCover = jest.fn<Promise<string | undefined>, [string]>();
jest.mock('./lookup', () => ({ bnfCover: (isbn: string) => mockBnfCover(isbn) }));

const id = '9782017080114';
const olCover = `https://covers.openlibrary.org/b/isbn/${id}-L.jpg?default=false`;
const bnfCover = 'https://catalogue.bnf.fr/couverture?&appName=NE&idArk=ark:/12148/cb45651350v&couverture=1';
const webFile = `file:///document/covers/${id}-web.jpg`;
const download = File.downloadFileAsync;
let db: Db;

const bookOf = async () => {
  const book = await getBook(db, id);
  if (!book) throw new Error('missing book');
  return book;
};
const downloaded = () => download.mock.calls.map(([url]) => url);

/** As on a phone: an error status rejects, and Android may leave a partial file. */
function answerStatus(status: number) {
  download.mockImplementationOnce(async (_url, file) => {
    disk.set(file.uri, 'partial');
    throw new Error(`UnableToDownloadException: response has status: ${status}`);
  });
}

beforeEach(async () => {
  resetDisk();
  mockBnfCover.mockReset().mockResolvedValue(bnfCover);
  db = await openTestDb();
  await addBook(db, { title: 'T', author: '', genre: null, isbn: id }, new Date('2026-12-17T10:00:00Z'));
});

test('Open Library d’abord, téléchargée sans vérification préalable', async () => {
  expect(await ensureCover(db, await bookOf())).toBe(true);
  expect(downloaded()).toEqual([olCover]);
  expect(mockBnfCover).not.toHaveBeenCalled();
});

test('Open Library sans image : celle de la BnF, sans fichier partiel laissé', async () => {
  answerStatus(404);
  expect(await ensureCover(db, await bookOf())).toBe(true);
  expect(downloaded()).toEqual([olCover, bnfCover]);
  expect((await bookOf()).cover).toBe(`${id}-web.jpg`);
  expect([...disk.keys()]).toEqual([webFile]);
});

test('aucune image nulle part : pas de couverture, aucun fichier', async () => {
  answerStatus(404);
  answerStatus(500);
  expect(await ensureCover(db, await bookOf())).toBe(false);
  expect((await bookOf()).cover).toBeNull();
  expect(disk.size).toBe(0);
});

test('la BnF ne connaît pas d’image : seule Open Library est demandée', async () => {
  mockBnfCover.mockResolvedValue(undefined);
  answerStatus(404);
  expect(await ensureCover(db, await bookOf())).toBe(false);
  expect(downloaded()).toEqual([olCover]);
});

test('hors ligne : pas de couverture, pas d’erreur', async () => {
  download.mockRejectedValueOnce(new Error('offline')).mockRejectedValueOnce(new Error('offline'));
  expect(await ensureCover(db, await bookOf())).toBe(false);
  expect(disk.size).toBe(0);
});

test('adresse déjà trouvée : elle seule est téléchargée, rien n’est recherché', async () => {
  expect(await ensureCover(db, await bookOf(), bnfCover)).toBe(true);
  expect(downloaded()).toEqual([bnfCover]);
  expect(mockBnfCover).not.toHaveBeenCalled();
});
