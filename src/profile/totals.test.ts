import { addBook, type Book } from '../books/books';
import { addReading } from '../readings/readings';
import type { Db } from '../shared/db';
import { openTestDb } from '../test/openTestDb';
import { countByGenre, readingTotals } from './totals';

const now = new Date('2026-12-17T10:00:00Z');

let db: Db;
let a: string;
let b: string;
beforeEach(async () => {
  db = await openTestDb();
  a = (await addBook(db, { title: 'A', author: '', genre: null, isbn: '' }, now)).id;
  b = (await addBook(db, { title: 'B', author: '', genre: null, isbn: '' }, now)).id;
});

test('temps total et jours distincts', async () => {
  expect(await readingTotals(db)).toEqual({ minutes: 0, days: 0 });
  await addReading(db, a, '2026-12-17', 10, now);
  await addReading(db, b, '2026-12-17', 20, now);
  await addReading(db, a, '2020-01-01', 30, now);
  expect(await readingTotals(db)).toEqual({ minutes: 60, days: 2 });
});
test('livres terminés par genre, le plus lu en premier, sans genre à la fin', () => {
  const book = (genre: string | null, status = 'finished') => ({ genre, status }) as Book;
  expect(countByGenre([book(null), book(null), book(null), book('Roman'), book('Essai'), book('Policier'),
    book('Policier'), book('Roman', 'reading'), book('Fantasy', 'toRead'), book('Essai', 'abandoned')])).toEqual([
    { genre: 'Policier', count: 2 }, { genre: 'Essai', count: 1 }, { genre: 'Roman', count: 1 },
    { genre: null, count: 3 }]);
});
