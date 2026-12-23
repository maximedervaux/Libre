import { addBook, type Book } from '../books/books';
import type { Db } from '../shared/db';
import { openTestDb } from '../test/openTestDb';
import { addReading } from './readings';
import { finishedCounts, minutesByDate, monthLabels, weekDays, yearGrid, yearStart } from './stats';

const now = new Date('2026-12-17T10:00:00Z');

let db: Db;
let a: string;
let b: string;
beforeEach(async () => {
  db = await openTestDb();
  a = (await addBook(db, { title: 'A', author: '', genre: null, isbn: '' }, now)).id;
  b = (await addBook(db, { title: 'B', author: '', genre: null, isbn: '' }, now)).id;
});

test('la semaine va du lundi au dimanche', () => {
  expect(weekDays('2026-12-17')[0]).toBe('2026-12-14'); // jeudi
  expect(weekDays('2026-12-20')).toEqual(weekDays('2026-12-14'));
  expect(weekDays('2026-12-20')[6]).toBe('2026-12-20');
});

test('minutes additionnées par jour, tous livres confondus', async () => {
  await addReading(db, a, '2026-12-17', 10, now);
  await addReading(db, b, '2026-12-17', 20, now);
  await addReading(db, a, '2025-01-01', 99, now);
  expect(yearStart('2026-12-17')).toBe('2025-12-15');
  expect([...(await minutesByDate(db, '2025-12-15'))]).toEqual([['2026-12-17', 30]]);
});

test('vue annuelle', () => {
  const grid = yearGrid(new Map([['2026-12-17', 30]]), '2026-12-17');
  expect(grid).toHaveLength(53);
  expect(grid[0]![0]).toEqual({ date: '2025-12-15', minutes: 0, level: 0 });
  expect(grid[52]).toEqual([
    expect.objectContaining({ date: '2026-12-14' }), expect.objectContaining({ date: '2026-12-15' }),
    expect.objectContaining({ date: '2026-12-16' }), { date: '2026-12-17', minutes: 30, level: 3 }, null, null, null]);
  const dates = grid.flat().flatMap((day) => (day ? [day.date] : []));
  expect(new Set(dates).size).toBe(368); // aucun jour perdu ou doublé au changement d'heure
});

test.each([[0, 0], [1, 1], [14, 1], [15, 2], [29, 2], [30, 3], [59, 3], [60, 4]])('%i min : nuance %i', (minutes, level) =>
  expect(yearGrid(new Map([['2026-12-17', minutes]]), '2026-12-17')[52]![3]!.level).toBe(level));

test('une lecture dans le futur ne change pas la vue annuelle', () => {
  const future = new Map([['2026-12-18', 30], ['2031-01-01', 30]]);
  expect(yearGrid(future, '2026-12-17')).toEqual(yearGrid(new Map(), '2026-12-17'));
});

test('noms des mois : sur la semaine du 1er, sans se chevaucher', () => {
  const grid = yearGrid(new Map(), '2026-12-17');
  expect(monthLabels(grid, 3)).toEqual([
    { week: 2, name: 'janv.' }, { week: 6, name: 'févr.' }, { week: 10, name: 'mars' },
    { week: 15, name: 'avr.' }, { week: 19, name: 'mai' }, { week: 24, name: 'juin' },
    { week: 28, name: 'juil.' }, { week: 32, name: 'août' }, { week: 37, name: 'sept.' },
    { week: 41, name: 'oct.' }, { week: 45, name: 'nov.' }, { week: 50, name: 'déc.' },
  ]);
  const large = monthLabels(grid, 6).map(({ week }) => week);
  expect(large).toEqual([2, 10, 19, 28, 37, 45]);
});

test('livres terminés, selon l’année locale', () => {
  const book = (finishedAt: string | null, status = 'finished') => ({ finishedAt, status }) as Book;
  const books = [book('2025-12-31T23:30:00Z'), book('2025-06-01T10:00:00Z'), book(null, 'reading'), book(null, 'abandoned')];
  expect(finishedCounts(books, 2026)).toEqual({ year: 1, total: 2 });
  // Terminé sans date : dans le total, pas dans l'année.
  expect(finishedCounts([...books, book(null)], 2026)).toEqual({ year: 1, total: 3 });
});
