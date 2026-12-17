import { addBook } from '../books/books';
import { openTestDb } from '../test/openTestDb';
import { listGenres, resolveGenre } from './genres';

const now = new Date('2026-12-17T10:00:00Z');

test('un genre créé s’ajoute à la liste, sans doublon', async () => {
  const db = await openTestDb();
  const book = { title: 'T', author: '', genre: 'Voyage', isbn: '' };
  await addBook(db, book, now);
  await addBook(db, { ...book, genre: 'Voyage' }, now);
  await addBook(db, { ...book, genre: 'roman' }, now);
  const genres = await listGenres(db);
  expect(genres.slice(-1)).toEqual(['Voyage']);
  expect(genres).toHaveLength(12);
  expect(resolveGenre(' voyage ', genres)).toBe('Voyage');
  expect(resolveGenre('poesie', genres)).toBe('Poésie');
  expect(resolveGenre('Cuisine', genres)).toBe('Cuisine');
  expect(resolveGenre('  ', genres)).toBeNull();
});

test('les genres créés sont classés par ordre alphabétique français', async () => {
  const db = await openTestDb();
  for (const genre of ['Voyage', 'Écologie', 'Cuisine'])
    await addBook(db, { title: 'T', author: '', genre, isbn: '' }, now);
  expect((await listGenres(db)).slice(11)).toEqual(['Cuisine', 'Écologie', 'Voyage']);
});
