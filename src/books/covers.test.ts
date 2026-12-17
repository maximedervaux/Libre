import { openTestDb } from '../test/openTestDb';
import type { Db } from '../shared/db';
import { addBook, deleteBook, getBook } from './books';
import { clearCovers, deleteCover, ensureCover, reloadCovers } from './covers';

const mockDownload = jest.fn<Promise<unknown>, unknown[]>();
const mockDelete = jest.fn();
const mockDirDelete = jest.fn();
let mockExists = true;

jest.mock('expo-file-system', () => ({
  File: class {
    static downloadFileAsync(...args: unknown[]): Promise<unknown> {
      return mockDownload(...args);
    }
    uri: string;
    constructor(_dir: unknown, name: string) {
      this.uri = `file:///covers/${name}`;
    }
    get exists() {
      return mockExists;
    }
    delete() {
      mockDelete();
    }
  },
  Directory: class {
    create() {}
    get exists() {
      return mockExists;
    }
    delete() {
      mockDirDelete();
    }
  },
  Paths: { document: {} },
}));

const now = new Date('2026-12-17T10:00:00Z');
const id = '9782070360024';
let db: Db;

async function bookOf(bookId: string) {
  const book = await getBook(db, bookId);
  if (!book) throw new Error('missing book');
  return book;
}

beforeEach(async () => {
  jest.resetAllMocks();
  mockExists = true;
  db = await openTestDb();
  await addBook(db, { title: 'T', author: '', genre: null, isbn: id }, now);
});

test('enregistre la couverture', async () => {
  mockDownload.mockResolvedValue(undefined);
  expect(await ensureCover(db, await bookOf(id))).toBe(true);
  expect((await bookOf(id)).cover).toBe(`${id}.jpg`);
  expect(await ensureCover(db, await bookOf(id))).toBe(false); // déjà là
  expect(mockDownload).toHaveBeenCalledTimes(1);
});

test('image absente ou hors ligne : pas de couverture, pas d’erreur, pas de fichier partiel', async () => {
  mockDownload.mockRejectedValue(new Error('404'));
  expect(await ensureCover(db, await bookOf(id))).toBe(false);
  expect((await bookOf(id)).cover).toBeNull();
  expect(mockDelete).toHaveBeenCalled();
});

test('sans ISBN, aucune requête', async () => {
  const local = await addBook(db, { title: 'T', author: '', genre: null, isbn: '' }, now);
  expect(await ensureCover(db, await bookOf(local.id))).toBe(false);
  expect(mockDownload).not.toHaveBeenCalled();
});

test('livre supprimé pendant le téléchargement : le fichier est effacé', async () => {
  const book = await bookOf(id);
  mockDownload.mockImplementation(() => deleteBook(db, id));
  expect(await ensureCover(db, book)).toBe(false);
  expect(mockDelete).toHaveBeenCalled();
});

test('deux appels simultanés : un seul téléchargement, le fichier reste', async () => {
  mockDownload.mockResolvedValue(undefined);
  const book = await bookOf(id);
  expect(await Promise.all([ensureCover(db, book), ensureCover(db, book)])).toEqual([true, true]);
  expect(mockDownload).toHaveBeenCalledTimes(1);
  expect((await bookOf(id)).cover).toBe(`${id}.jpg`);
  expect(mockDelete).not.toHaveBeenCalled();
});

test('un appel en échec ne bloque pas le suivant', async () => {
  mockDownload.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
  const book = await bookOf(id);
  expect(await ensureCover(db, book)).toBe(false);
  expect(await ensureCover(db, book)).toBe(true);
  expect(mockDownload).toHaveBeenCalledTimes(2);
});

test('livre périmé dont la couverture est déjà enregistrée : rien n’est retéléchargé ni effacé', async () => {
  mockDownload.mockResolvedValue(undefined);
  const stale = await bookOf(id);
  expect(await ensureCover(db, stale)).toBe(true);
  mockDownload.mockRejectedValue(new Error('offline'));
  expect(await ensureCover(db, stale)).toBe(true);
  expect(mockDownload).toHaveBeenCalledTimes(1);
  expect(mockDelete).not.toHaveBeenCalled();
});

test('effacer une couverture ou le dossier absents ne lève rien', () => {
  mockExists = false;
  expect(() => deleteCover(`${id}.jpg`)).not.toThrow();
  expect(() => deleteCover(null)).not.toThrow();
  expect(() => clearCovers()).not.toThrow();
  expect(mockDelete).not.toHaveBeenCalled();
  expect(mockDirDelete).not.toHaveBeenCalled();
});

test('effacer une couverture présente supprime le fichier', () => {
  deleteCover(`${id}.jpg`);
  clearCovers();
  expect(mockDelete).toHaveBeenCalledTimes(1);
  expect(mockDirDelete).toHaveBeenCalledTimes(1);
});

test('couvertures effacées pendant un téléchargement : le livre n’annonce pas une image disparue', async () => {
  const book = await bookOf(id);
  mockDownload.mockImplementation(async () => clearCovers());
  expect(await ensureCover(db, book)).toBe(false);
  expect((await bookOf(id)).cover).toBeNull();
});

describe('après un import', () => {
  const second = '9782070368228';
  beforeEach(() => addBook(db, { title: 'S', author: '', genre: null, isbn: second }, now));

  test('tout est effacé puis retéléchargé, un livre à la fois, malgré un échec', async () => {
    await db.runAsync("UPDATE books SET cover = 'ancienne.jpg'");
    let running = 0;
    let most = 0;
    mockDownload.mockImplementation(async (url) => {
      most = Math.max(most, ++running);
      await new Promise((resolve) => setTimeout(resolve, 1));
      running--;
      if (String(url).includes(second)) throw new Error('403');
    });
    await reloadCovers(db);
    expect(mockDirDelete).toHaveBeenCalledTimes(1);
    expect(most).toBe(1);
    expect((await bookOf(id)).cover).toBe(`${id}.jpg`);
    expect((await bookOf(second)).cover).toBeNull();
  });

  test('un nouvel import arrête le précédent', async () => {
    mockDownload.mockImplementationOnce(async () => clearCovers());
    await reloadCovers(db);
    expect(mockDownload).toHaveBeenCalledTimes(1);
  });

  test('base fermée : s’arrête sans erreur', async () => {
    const closed = { ...db, getFirstAsync: () => Promise.reject(new Error('closed')) };
    await expect(reloadCovers(closed)).resolves.toBeUndefined();
    expect(mockDownload).not.toHaveBeenCalled();
  });
});
