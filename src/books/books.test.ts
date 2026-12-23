import { openTestDb } from '../test/openTestDb';
import type { Db } from '../shared/db';
import { addBook, deleteBook, getBook, hasBooks, isbnOf, listBooks, setStatus, updateBook } from './books';

const now = new Date('2026-12-17T10:00:00Z');
const camus = { title: ' L’étranger ', author: ' Albert Camus ', genre: 'Roman', isbn: '2-07-036002-4' };
const plain = (title: string) => ({ title, author: '', genre: null, isbn: '' });

let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

test('l’ISBN sert d’identifiant', async () => {
  expect(await addBook(db, camus, now)).toEqual({ id: '9782070360024', existing: false });
  expect(await getBook(db, '9782070360024')).toMatchObject(
    { title: 'L’étranger', author: 'Albert Camus', genre: 'Roman', status: 'toRead', cover: null });
  expect(isbnOf('9782070360024')).toBe('9782070360024');
});

test('un ISBN déjà présent renvoie le livre existant, inchangé', async () => {
  await addBook(db, camus, now);
  expect(await addBook(db, { ...camus, title: 'Autre', isbn: '9782070360024' }, now))
    .toEqual({ id: '9782070360024', existing: true });
  expect((await listBooks(db)).map((b) => b.title)).toEqual(['L’étranger']);
});

test('sans ISBN : identifiants locaux distincts, dernier ajouté en premier', async () => {
  const a = await addBook(db, plain('Un'), now);
  const b = await addBook(db, plain('Deux'), now);
  expect(a.id).toMatch(/^local-/);
  expect(a.id).not.toBe(b.id);
  expect(isbnOf(a.id)).toBeNull();
  expect((await listBooks(db)).map((x) => x.title)).toEqual(['Deux', 'Un']);
});

test('refuse un titre vide ou un ISBN faux', async () => {
  await expect(addBook(db, plain('  '), now)).rejects.toThrow('Le titre est obligatoire.');
  await expect(addBook(db, { ...plain('T'), isbn: '123' }, now)).rejects.toThrow('Cet ISBN n’est pas valide.');
  const { id } = await addBook(db, plain('T'), now);
  await expect(updateBook(db, id, plain(' '))).rejects.toThrow('Le titre est obligatoire.');
});

test('un genre vide est enregistré sans genre', async () => {
  const { id } = await addBook(db, { ...plain('T'), genre: '  ' }, now);
  expect((await getBook(db, id))?.genre).toBeNull();
});

test('terminer puis reprendre un livre', async () => {
  const { id } = await addBook(db, camus, now);
  await setStatus(db, id, 'finished', now);
  expect(await getBook(db, id)).toMatchObject({ status: 'finished', finishedAt: now.toISOString() });
  await setStatus(db, id, 'reading', now);
  expect(await getBook(db, id)).toMatchObject({ status: 'reading', finishedAt: null });
});

test('terminer un livre déjà terminé ne change rien', async () => {
  const { id } = await addBook(db, camus, now);
  expect(await setStatus(db, id, 'finished', now)).toBe(true);
  expect(await setStatus(db, id, 'finished', new Date('2027-01-01T00:00:00Z'))).toBe(false);
  expect((await getBook(db, id))?.finishedAt).toBe(now.toISOString());
});

test('reprendre un livre efface ses classements', async () => {
  const { id } = await addBook(db, camus, now);
  await setStatus(db, id, 'finished', now);
  await db.runAsync("UPDATE books SET overallRank = 1, genreRank = 1, rankedAt = 'd' WHERE id = ?", id);
  await setStatus(db, id, 'reading', now);
  expect(await getBook(db, id)).toMatchObject({ overallRank: null, genreRank: null, rankedAt: null });
});

test('abandonner un livre terminé efface sa date de fin et ses classements, et rien d’autre', async () => {
  const { id } = await addBook(db, { ...camus, pages: '194' }, now);
  await db.runAsync("INSERT INTO readings (bookId, date, minutes, createdAt) VALUES (?, '2026-12-17', 20, 'd')", id);
  await db.runAsync("INSERT INTO notes (bookId, text, page, createdAt, updatedAt) VALUES (?, 'n', 12, 'd', 'd')", id);
  const before = await getBook(db, id);
  await setStatus(db, id, 'finished', now);
  await db.runAsync("UPDATE books SET overallRank = 1, genreRank = 1, rankedAt = 'd' WHERE id = ?", id);
  expect(await setStatus(db, id, 'abandoned', now)).toBe(true);
  expect(await getBook(db, id)).toEqual({ ...before, status: 'abandoned' });
  expect(await setStatus(db, id, 'abandoned', now)).toBe(false);
  for (const table of ['readings', 'notes']) expect(await db.getAllAsync(`SELECT * FROM ${table}`)).toHaveLength(1);
});

test('changer de genre efface le rang dans le genre, pas le rang général', async () => {
  const { id } = await addBook(db, camus, now);
  await db.runAsync('UPDATE books SET overallRank = 2, genreRank = 3 WHERE id = ?', id);
  await updateBook(db, id, { title: 'T', author: 'A', genre: 'Roman' });
  expect(await getBook(db, id)).toMatchObject({ overallRank: 2, genreRank: 3 });
  await updateBook(db, id, { title: 'T', author: 'A', genre: 'Essai' });
  expect(await getBook(db, id)).toMatchObject({ overallRank: 2, genreRank: null, genre: 'Essai' });
});

test('nombre de pages : ajouté, gardé, corrigé, effacé', async () => {
  const { id } = await addBook(db, { ...camus, pages: ' 194 ' }, now);
  const pages = async () => (await getBook(db, id))!.pages;
  expect(await pages()).toBe(194);
  await updateBook(db, id, { title: 'T', author: 'A', genre: 'Essai' }); // pages not given
  expect(await pages()).toBe(194);
  await updateBook(db, id, { title: 'T', author: 'A', genre: 'Essai', pages: '200' });
  expect(await pages()).toBe(200);
  await updateBook(db, id, { title: 'T', author: 'A', genre: 'Essai', pages: '' });
  expect(await pages()).toBeNull();
});

test('nombre de pages invalide : refusé, rien n’est enregistré', async () => {
  await expect(addBook(db, { ...camus, pages: '0' }, now)).rejects.toThrow('Ce nombre de pages n’est pas valide.');
  expect(await listBooks(db)).toEqual([]);
  const { id } = await addBook(db, plain('T'), now);
  expect((await getBook(db, id))!.pages).toBeNull();
  await expect(updateBook(db, id, { ...plain('U'), pages: '1,5' })).rejects.toThrow('Ce nombre de pages');
  expect((await getBook(db, id))!.title).toBe('T');
});

test('supprimer un livre supprime lectures, notes et minuteur', async () => {
  const { id } = await addBook(db, camus, now);
  await db.runAsync("INSERT INTO readings (bookId, date, minutes, createdAt) VALUES (?, '2026-12-17', 20, 'd')", id);
  await db.runAsync("INSERT INTO notes (bookId, text, createdAt, updatedAt) VALUES (?, 'n', 'd', 'd')", id);
  await db.runAsync("INSERT INTO timer VALUES (1, ?, 'd', 0, NULL)", id);
  await deleteBook(db, id);
  for (const table of ['books', 'readings', 'notes', 'timer'])
    expect(await db.getAllAsync(`SELECT * FROM ${table}`)).toEqual([]);
});

test('savoir s’il y a des livres sans tous les charger', async () => {
  expect(await hasBooks(db)).toBe(false);
  await addBook(db, plain('A'), now);
  expect(await hasBooks(db)).toBe(true);
});
