import { addBook, getBook, setStatus } from '../books/books';
import { saveNote } from '../notes/notes';
import { setCurrentPage } from '../notes/progress';
import { saveRanking } from '../ranking/ranking';
import { addReading } from '../readings/readings';
import type { Db } from '../shared/db';
import { openTestDb } from '../test/openTestDb';
import { startTimer } from '../timer/timer';
import { createBackup } from './createBackup';
import { parseBackup } from './parseBackup';
import { restoreBackup } from './restoreBackup';

const now = new Date('2026-12-17T10:00:00Z');
const later = new Date('2026-12-18T08:30:00Z');

let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

/** One book in each status, one without ISBN, a genre made by the reader, gaps in the ranks. */
async function seed(to: Db) {
  const add = async (title: string, genre: string | null, isbn = '', pages = '') =>
    (await addBook(to, { title, author: 'Autrice', genre, isbn, pages }, now)).id;
  await add('À lire', null);
  const abandoned = await add('Laissé', null);
  const reading = await add('L’étranger', 'Roman', '9782070360024', '194');
  const a = await add('Été « 1 »', 'Mangas d’Osaka');
  const b = await add('Fini\n2', 'Mangas d’Osaka');
  const c = await add('Retiré', 'Mangas d’Osaka');
  for (const id of [a, b, c]) await setStatus(to, id, 'finished', later);
  await addReading(to, abandoned, '2026-12-15', 12, now);
  await saveNote(to, { bookId: abandoned, text: 'Trop long', page: '40', chapter: '' }, now);
  await setStatus(to, abandoned, 'abandoned', later);
  await addReading(to, reading, '2026-12-16', 30, now);
  await addReading(to, reading, '2025-02-28', 1440, later);
  await addReading(to, a, '2026-12-16', 1, now);
  await saveNote(to, { bookId: reading, text: 'Un\n"mot" 📖', page: '142', chapter: 'Deux' }, now);
  await saveNote(to, { bookId: reading, text: 'Fin', page: '99999', chapter: '' }, later);
  await saveNote(to, { bookId: reading, text: 'Seule', page: '', chapter: '' }, later);
  await setCurrentPage(to, abandoned, 40, now);
  await setCurrentPage(to, reading, 160, later);
  await saveRanking(to, { kind: 'overall' }, [c, b, a], now);
  await saveRanking(to, { kind: 'genre', genre: 'Mangas d’Osaka' }, [a, c, b], later);
  await to.runAsync('UPDATE books SET overallRank = NULL, genreRank = NULL WHERE id = ?', c);
}

test('exporter puis importer redonne les mêmes données', async () => {
  await seed(db);
  const backup = await createBackup(db, now);
  const other = await openTestDb();
  await addBook(other, { title: 'Ancien', author: '', genre: null, isbn: '' }, now);
  await restoreBackup(other, parseBackup(JSON.stringify(backup)));
  expect(await createBackup(other, now)).toEqual(backup);
  expect(backup.version).toBe(5);
  expect(await getBook(other, '9782070360024')).toMatchObject({
    pages: 194, currentPage: 160, pageAt: later.toISOString(),
  });
  expect(backup.books.map(({ status }) => status)).toContain('abandoned');
});
test('une sauvegarde de la 1.4 : la page passe sur le livre, les notes sans texte ne reviennent pas', async () => {
  const old = { ...note, text: '', createdAt: later.toISOString() };
  const notes = [{ ...note, page: 10 }, { ...old, page: 142 }, { ...old, chapter: 'La plage' }];
  const text = JSON.stringify({ app: 'libre', version: 4, exportedAt: iso, books: [{ ...book, notes }] });
  await restoreBackup(db, parseBackup(text));
  expect(await getBook(db, book.id)).toMatchObject({ currentPage: 142, pageAt: later.toISOString() });
  expect(await db.getAllAsync('SELECT text, page, chapter FROM notes')).toEqual([{ text: 'n', page: 10, chapter: null }]);
});
test('l’export contient tout, sauf les couvertures', async () => {
  await seed(db);
  await db.runAsync("UPDATE books SET cover = 'x.jpg'");
  const { books } = await createBackup(db, now);
  expect(books.map((book) => [book.title, book.readings.length, book.notes.length])).toEqual([
    ['À lire', 0, 0], ['Laissé', 1, 1], ['L’étranger', 2, 3], ['Été « 1 »', 1, 0], ['Fini\n2', 0, 0], ['Retiré', 0, 0],
  ]);
  expect(JSON.stringify(books)).not.toContain('cover');
});
test('un livre supprimé pendant l’export n’y reste pas sans ses notes', async () => {
  await seed(db);
  let reads = 0;
  const busy: Db = {
    ...db,
    getAllAsync: async <T>(sql: string) => {
      if (reads++ === 1) await db.runAsync("DELETE FROM books WHERE id = '9782070360024'");
      return db.getAllAsync<T>(sql);
    },
  };
  const { books } = await createBackup(busy, now);
  expect(books.map((book) => book.title)).not.toContain('L’étranger');
});
test('un livre terminé sans date de fin garde sa date inconnue', async () => {
  const { id } = await addBook(db, { title: 'Candide', author: '', genre: null, isbn: '' }, now);
  await db.runAsync("UPDATE books SET status = 'finished' WHERE id = ?", id);
  const backup = await createBackup(db, now);
  await restoreBackup(db, parseBackup(JSON.stringify(backup)));
  expect(await getBook(db, id)).toMatchObject({ status: 'finished', finishedAt: null });
});
test('une base vide s’exporte et s’importe', async () => {
  const backup = await createBackup(db, now);
  expect(parseBackup(JSON.stringify(backup))).toEqual(backup);
});
test('importer remplace tout, minuteur et couvertures compris', async () => {
  const empty = await createBackup(db, now);
  await seed(db);
  await db.runAsync("UPDATE books SET cover = 'x.jpg'");
  const backup = await createBackup(db, now);
  await startTimer(db, '9782070360024', now);
  await restoreBackup(db, backup);
  expect(await db.getAllAsync('SELECT * FROM books WHERE cover IS NOT NULL')).toEqual([]);
  expect(await db.getAllAsync('SELECT * FROM timer')).toEqual([]);
  await restoreBackup(db, empty);
  for (const table of ['books', 'readings', 'notes'])
    expect(await db.getAllAsync(`SELECT * FROM ${table}`)).toEqual([]);
});

const iso = now.toISOString();
const book = { id: '9782070360024', title: 'T', author: '', genre: null, status: 'toRead', addedAt: iso,
  finishedAt: null, overallRank: null, genreRank: null, rankedAt: null, pages: null, photo: null, currentPage: null, pageAt: null, readings: [], notes: [] };
const file = (...books: unknown[]) => JSON.stringify({ app: 'libre', version: 5, exportedAt: iso, books });
const reading = { date: '2026-02-01', minutes: 10, createdAt: iso };
const note = { text: 'n', page: null, chapter: null, createdAt: iso, updatedAt: iso };

test('le modèle de test est valide', () =>
  expect(parseBackup(file({ ...book, readings: [reading], notes: [note] })).books).toHaveLength(1));
test.each([
  ['pas du JSON', '{'], ['null', 'null'], ['autre fichier', '{"books":[]}'],
  ['titre vide', file({ ...book, title: ' ' })],
  ['identifiant faux', file({ ...book, id: '9782070360025' })],
  ['identifiant en double', file(book, book)],
  ['état inconnu', file({ ...book, status: 'lu' })],
  ['livre classé sans être terminé', file({ ...book, overallRank: 1 })],
  ['date d’ajout impossible', file({ ...book, addedAt: 'hier' })],
  ['jour impossible', file({ ...book, readings: [{ ...reading, date: '2026-02-30' }] })],
  ['minutes négatives', file({ ...book, readings: [{ ...reading, minutes: -1 }] })],
  ['note vide', file({ ...book, notes: [{ ...note, text: '' }] })],
])('refuse : %s', (_name, text) =>
  expect(() => parseBackup(text)).toThrow('Ce fichier n’est pas une sauvegarde Libre valide.'));
test('refuse une version plus récente', () =>
  expect(() => parseBackup('{"app":"libre","version":6}')).toThrow('Cette sauvegarde vient d’une version plus récente de Libre.'));
test('un échec pendant l’import ne modifie rien', async () => {
  await seed(db);
  const before = await createBackup(db, now);
  await expect(restoreBackup(db, { ...before, books: [...before.books, before.books[0]!] })).rejects.toThrow();
  expect(await createBackup(db, now)).toEqual(before);
});
test('un échec après l’insertion des livres ne modifie rien non plus', async () => {
  await seed(db);
  const before = await createBackup(db, now);
  const [first, ...others] = before.books;
  const broken = { ...first!, readings: [{ date: '2026-12-01', minutes: 0, createdAt: iso }] };
  await expect(restoreBackup(db, { ...before, books: [broken, ...others] })).rejects.toThrow();
  expect(await createBackup(db, now)).toEqual(before);
});

test('les photos ne sont pas envoyées à la base', async () => {
  await seed(db);
  const backup = await createBackup(db, now);
  const books = backup.books.map((book) => ({ ...book, photo: '/9j/AAAA' }));
  const runAsync = jest.spyOn(db, 'runAsync');
  await restoreBackup(db, { ...backup, books });
  const sent = runAsync.mock.calls.flatMap(([, ...params]) => params);
  expect(sent).toHaveLength(3); // books, readings, notes
  for (const text of sent) expect(text).not.toMatch(/photo|\/9j\//);
  expect(await createBackup(db, now)).toEqual(backup);
});
