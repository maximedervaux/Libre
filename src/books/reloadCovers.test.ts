import type { Db } from '../shared/db';
import { openTestDb } from '../test/openTestDb';
import { addBook, getBook } from './books';
import { clearCovers, reloadCovers } from './covers';

jest.mock('./lookup', () => ({
  findCover: async (isbn: string) => {
    if (mockNeedsBnf(isbn)) mockSearches++;
    return `https://exemple.fr/${isbn}.jpg`;
  },
  bnfSearches: () => mockSearches,
}));

let mockSearches = 0;
const mockNeedsBnf = jest.fn<boolean, [string]>();

const mockDownload = jest.fn<Promise<unknown>, unknown[]>();
const mockDirDelete = jest.fn();

jest.mock('expo-file-system', () => ({
  File: class {
    static downloadFileAsync(...args: unknown[]): Promise<unknown> {
      return mockDownload(...args);
    }
    exists = false;
  },
  Directory: class {
    exists = true;
    create() {}
    delete() {
      mockDirDelete();
    }
  },
  Paths: { document: {} },
}));

const id = '9782070360024';
const second = '9782070368228';
let db: Db;

const coverOf = async (bookId: string) => (await getBook(db, bookId))!.cover;

beforeEach(async () => {
  jest.resetAllMocks();
  db = await openTestDb();
  for (const isbn of [id, second]) {
    await addBook(db, { title: 'T', author: '', genre: null, isbn }, new Date('2026-12-17T10:00:00Z'));
  }
});

test('après un import, tout est effacé puis retéléchargé, un livre à la fois, malgré un échec', async () => {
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
  expect(await coverOf(id)).toBe(`${id}-web.jpg`);
  expect(await coverOf(second)).toBeNull();
});

test('une seconde d’attente après un livre cherché à la BnF, aucune après les autres', async () => {
  const third = '9782266320481';
  await addBook(db, { title: 'T', author: '', genre: null, isbn: third }, new Date('2026-12-18T10:00:00Z'));
  mockNeedsBnf.mockImplementation((isbn) => isbn !== third); // the last added goes first
  mockDownload.mockResolvedValue(undefined);
  const wait = jest.spyOn(globalThis, 'setTimeout').mockImplementation((then) => {
    then();
    return 0 as unknown as ReturnType<typeof setTimeout>;
  });
  await reloadCovers(db);
  const waits = wait.mock.calls.map(([, ms]) => ms);
  wait.mockRestore();
  expect(mockDownload).toHaveBeenCalledTimes(3);
  expect(waits).toEqual([1000]); // between the two last ones, not after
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
