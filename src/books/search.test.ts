import { openTestDb } from '../test/openTestDb';
import type { Db } from '../shared/db';
import { addBook, listBooks } from './books';
import { filterBooks } from './search';

const now = new Date('2026-12-17T10:00:00Z');
const camus = { title: 'L’étranger', author: 'Albert Camus', genre: 'Roman', isbn: '2-07-036002-4' };

let db: Db;
beforeEach(async () => {
  db = await openTestDb();
  await addBook(db, camus, now);
});

test.each(["l'etranger", 'CAMUS', ' étran ', ''])('« %s » trouve le livre', async (query) => {
  expect(filterBooks(await listBooks(db), query, null)).toHaveLength(1);
});

test('écarte les autres titres et les autres états', async () => {
  expect(filterBooks(await listBooks(db), 'zola', null)).toEqual([]);
  expect(filterBooks(await listBooks(db), '', 'finished')).toEqual([]);
});
