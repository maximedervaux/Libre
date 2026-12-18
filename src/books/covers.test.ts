import { openTestDb } from '../test/openTestDb';
import type { Db } from '../shared/db';
import { addBook, deleteBook, getBook } from './books';
import { deleteCover } from './coverFiles';
import { clearCovers, ensureCover } from './covers';

const mockFindCover = jest.fn<Promise<string | null>, [string]>();
jest.mock('./lookup', () => ({
  findCover: (isbn: string) => mockFindCover(isbn),
  bnfSearches: () => 0,
}));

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
      mockDelete(this.uri);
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
  mockFindCover.mockResolvedValue('https://exemple.fr/couverture.jpg');
  db = await openTestDb();
  await addBook(db, { title: 'T', author: '', genre: null, isbn: id }, now);
});

test('enregistre la couverture', async () => {
  mockDownload.mockResolvedValue(undefined);
  expect(await ensureCover(db, await bookOf(id))).toBe(true);
  expect((await bookOf(id)).cover).toBe(`${id}-web.jpg`);
  expect(await ensureCover(db, await bookOf(id))).toBe(false); // déjà là
  expect(mockDownload).toHaveBeenCalledTimes(1);
});

test('télécharge l’image trouvée, d’où qu’elle vienne ; rien à chercher quand elle est déjà là', async () => {
  mockDownload.mockResolvedValue(undefined);
  const stale = await bookOf(id);
  await ensureCover(db, stale);
  expect(mockFindCover.mock.calls).toEqual([[id]]);
  expect(mockDownload.mock.calls[0]![0]).toBe('https://exemple.fr/couverture.jpg');
  await ensureCover(db, stale);
  await ensureCover(db, await bookOf(id));
  expect(mockFindCover).toHaveBeenCalledTimes(1);
});

test('aucune source n’a d’image : rien n’est téléchargé', async () => {
  mockFindCover.mockResolvedValue(null);
  expect(await ensureCover(db, await bookOf(id))).toBe(false);
  expect((await bookOf(id)).cover).toBeNull();
  expect(mockDownload).not.toHaveBeenCalled();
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
  expect(mockFindCover).not.toHaveBeenCalled();
  expect(mockDownload).not.toHaveBeenCalled();
});

test('livre supprimé pendant le téléchargement : le fichier est effacé', async () => {
  const book = await bookOf(id);
  mockDownload.mockImplementation(() => deleteBook(db, id));
  expect(await ensureCover(db, book)).toBe(false);
  expect(mockDelete).toHaveBeenCalled();
});

test('n’écrit ni n’efface jamais un fichier <id>.jpg, qui vient d’ailleurs', async () => {
  const book = await bookOf(id);
  const others = `file:///covers/${id}.jpg`;
  mockDownload.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
  await ensureCover(db, book);
  await ensureCover(db, book);
  const written = mockDownload.mock.calls.map(([, file]) => (file as { uri: string }).uri);
  expect(written).toHaveLength(2);
  expect(written).not.toContain(others);
  expect(mockDelete).toHaveBeenCalledTimes(1);
  expect(mockDelete).not.toHaveBeenCalledWith(others);
});

test.each(['la recherche', 'le téléchargement'])(
  'couverture enregistrée pendant %s : elle reste, le fichier téléchargé est effacé',
  async (moment) => {
    const book = await bookOf(id);
    const savePhoto = () => db.runAsync("UPDATE books SET cover = 'photo.jpg' WHERE id = ?", id);
    mockFindCover.mockImplementation(async () => {
      if (moment === 'la recherche') await savePhoto();
      return 'https://exemple.fr/couverture.jpg';
    });
    mockDownload.mockImplementation(async () => {
      if (moment === 'le téléchargement') await savePhoto();
    });
    expect(await ensureCover(db, book)).toBe(true);
    expect((await bookOf(id)).cover).toBe('photo.jpg');
    expect(mockDelete.mock.calls).toEqual([[`file:///covers/${id}-web.jpg`]]);
  },
);

test('deux appels simultanés : un seul téléchargement, le fichier reste', async () => {
  mockDownload.mockResolvedValue(undefined);
  const book = await bookOf(id);
  expect(await Promise.all([ensureCover(db, book), ensureCover(db, book)])).toEqual([true, true]);
  expect(mockDownload).toHaveBeenCalledTimes(1);
  expect((await bookOf(id)).cover).toBe(`${id}-web.jpg`);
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
