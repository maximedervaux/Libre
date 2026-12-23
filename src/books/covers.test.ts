import type { Db } from '../shared/db';
import { disk, File, resetDisk } from '../test/memoryFileSystem';
import { openTestDb } from '../test/openTestDb';
import { addBook, deleteBook, getBook } from './books';
import { deleteCover } from './coverFiles';
import { attempt, ensureCover } from './covers';

jest.mock('expo-file-system', () => jest.requireActual<object>('../test/memoryFileSystem'));
const mockBnf = jest.fn(async (): Promise<string | undefined> => undefined);
jest.mock('./lookup', () => ({ bnfCover: () => mockBnf() }));

const id = '9782070360024';
const webFile = `file:///document/covers/${id}-web.jpg`;
const draft = `file:///cache/covers/${id}.jpg`;
const download = File.downloadFileAsync;
let db: Db;

async function bookOf(bookId = id) {
  const book = await getBook(db, bookId);
  if (!book) throw new Error('missing book');
  return book;
}

beforeEach(async () => {
  resetDisk();
  db = await openTestDb();
  await addBook(db, { title: 'T', author: '', genre: null, isbn: id }, new Date('2026-12-17T10:00:00Z'));
});

test('enregistre la couverture', async () => {
  expect(await ensureCover(db, await bookOf())).toBe(true);
  expect((await bookOf()).cover).toBe(`${id}-web.jpg`);
  expect([...disk.keys()]).toEqual([webFile]);
  expect(await ensureCover(db, await bookOf())).toBe(false); // déjà là
  expect(download).toHaveBeenCalledTimes(1);
});

test('livre périmé dont la couverture est déjà enregistrée : rien n’est retéléchargé ni effacé', async () => {
  const stale = await bookOf();
  expect(await ensureCover(db, stale)).toBe(true);
  expect(await ensureCover(db, stale)).toBe(true);
  expect(download).toHaveBeenCalledTimes(1);
  expect(disk.has(webFile)).toBe(true);
});

test('sans ISBN, aucune requête', async () => {
  const local = await addBook(db, { title: 'T', author: '', genre: null, isbn: '' }, new Date());
  expect(await ensureCover(db, await bookOf(local.id))).toBe(false);
  expect(download).not.toHaveBeenCalled();
});

test('livre supprimé pendant le téléchargement : le fichier est effacé', async () => {
  const book = await bookOf();
  download.mockImplementationOnce(async (_url, file) => {
    disk.set(file.uri, 'downloaded');
    await deleteBook(db, id);
  });
  expect(await ensureCover(db, book)).toBe(false);
  expect(disk.size).toBe(0);
});

test('photo enregistrée pendant le téléchargement : elle reste, le fichier téléchargé est effacé', async () => {
  const book = await bookOf();
  download.mockImplementationOnce(async (_url, file) => {
    disk.set(file.uri, 'downloaded');
    await db.runAsync("UPDATE books SET cover = 'photos/photo.jpg' WHERE id = ?", id);
  });
  expect(await ensureCover(db, book)).toBe(true);
  expect((await bookOf()).cover).toBe('photos/photo.jpg');
  expect(disk.size).toBe(0);
});

test('fichier relié par un import pendant le téléchargement : il reste', async () => {
  const book = await bookOf();
  download.mockImplementationOnce(async (_url, file) => {
    disk.set(file.uri, 'downloaded');
    await db.runAsync('UPDATE books SET cover = ? WHERE id = ?', `${id}-web.jpg`, id);
  });
  expect(await ensureCover(db, book)).toBe(true);
  expect(disk.has(webFile)).toBe(true);
});

test('deux appels simultanés : un seul téléchargement, le fichier reste', async () => {
  const book = await bookOf();
  expect(await Promise.all([ensureCover(db, book), ensureCover(db, book)])).toEqual([true, true]);
  expect(download).toHaveBeenCalledTimes(1);
  expect((await bookOf()).cover).toBe(`${id}-web.jpg`);
  expect(disk.has(webFile)).toBe(true);
});

test('un appel en échec ne bloque pas le suivant', async () => {
  download.mockRejectedValueOnce(new Error('offline'));
  const book = await bookOf();
  expect(await ensureCover(db, book)).toBe(false);
  expect(await ensureCover(db, book)).toBe(true);
  expect(download).toHaveBeenCalledTimes(2);
});

test('n’écrit ni n’efface jamais un fichier <id>.jpg, qui vient d’ailleurs', async () => {
  const others = `file:///document/covers/${id}.jpg`;
  disk.set(others, 'other');
  download.mockRejectedValueOnce(new Error('offline'));
  const book = await bookOf();
  await ensureCover(db, book);
  await ensureCover(db, book);
  expect([...disk]).toEqual([[others, 'other'], [webFile, 'downloaded']]);
});

test('télécharge à part, et ne range l’image qu’une fois complète', async () => {
  let during: string[] = [];
  download.mockImplementationOnce(async (_url, file) => {
    disk.set(file.uri, 'partial');
    during = [...disk.keys()];
    await Promise.resolve();
    disk.set(file.uri, 'downloaded');
  });
  expect(await ensureCover(db, await bookOf())).toBe(true);
  expect(during).toEqual([draft]);
  expect([...disk]).toEqual([[webFile, 'downloaded']]);
});

test('téléchargement coupé : le morceau est effacé, une image déjà rangée reste', async () => {
  disk.set(webFile, 'old');
  download.mockImplementationOnce(async (_url, file) => {
    disk.set(file.uri, 'partial');
    throw new Error('connection reset');
  });
  expect(await ensureCover(db, await bookOf())).toBe(false);
  expect([...disk]).toEqual([[webFile, 'old']]);
});

test('une image restée d’un livre supprimé est remplacée', async () => {
  disk.set(webFile, 'old');
  const move = jest.spyOn(File.prototype, 'move');
  expect(await ensureCover(db, await bookOf())).toBe(true);
  expect(move.mock.calls.map(([, options]) => options)).toEqual([{ overwrite: true }]); // refused otherwise
  expect([...disk]).toEqual([[webFile, 'downloaded']]);
});

const BNF = 'https://catalogue.bnf.fr/couverture';
test.each([
  ['BnF hors ligne', 429, 'Unable to resolve host', 'refused'],
  ['BnF sans image', 429, 'status 500', 'refused'],
  ['BnF hors ligne après un 403', 403, 'Unable to resolve host', 'forbidden'],
  ['BnF qui refuse à son tour', 403, 'status 429', 'refused'],
  ['image absente, puis BnF hors ligne', 404, 'Unable to resolve host', 'unreachable'],
])('le plus grave des deux échecs est rendu : %s', async (_name, status, second, outcome) => {
  mockBnf.mockResolvedValueOnce(BNF);
  download.mockRejectedValueOnce(new Error(`status ${status}`)).mockRejectedValueOnce(new Error(second));
  expect(await attempt(db, await bookOf())).toBe(outcome);
});

test('un refus d’Open Library n’empêche pas de prendre l’image de la BnF', async () => {
  mockBnf.mockResolvedValueOnce(BNF);
  download.mockRejectedValueOnce(new Error('status 429'));
  expect(await attempt(db, await bookOf())).toBe('saved');
});

test('effacer une couverture absente ne lève rien ; présente, son fichier part', () => {
  expect(() => deleteCover(`${id}.jpg`)).not.toThrow();
  expect(() => deleteCover(null)).not.toThrow();
  disk.set(webFile, 'downloaded');
  deleteCover(`${id}-web.jpg`);
  expect(disk.size).toBe(0);
});
