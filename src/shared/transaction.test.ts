import { addBook, getBook } from '../books/books';
import { addReading, listReadings } from '../readings/readings';
import { openTestDb } from '../test/openTestDb';
import { finishTimer, getTimer, startTimer } from '../timer/timer';
import type { Db } from './db';
import { createQueue, inTransaction } from './transaction';

const now = new Date('2026-12-17T10:00:00Z');

let db: Db;
let book: string;
beforeEach(async () => {
  db = await openTestDb();
  book = (await addBook(db, { title: 'A', author: '', genre: null, isbn: '' }, now)).id;
});
const minutes = async () => (await listReadings(db, book)).map((r) => r.minutes).reverse();

test('deux transactions lancées ensemble réussissent, dans l’ordre', async () => {
  await Promise.all([
    addReading(db, book, '2026-12-17', 10, now),
    addReading(db, book, '2026-12-17', 20, now),
  ]);
  expect(await minutes()).toEqual([10, 20]);
});
test('après un échec, la file continue et l’échec est annulé seul', async () => {
  const results = await Promise.allSettled([
    inTransaction(db, async () => {
      await db.runAsync("UPDATE books SET title = 'B'");
      throw new Error('disque plein');
    }),
    addReading(db, book, '2026-12-17', 20, now),
  ]);
  expect(results.map((r) => r.status)).toEqual(['rejected', 'fulfilled']);
  expect((await getBook(db, book))!.title).toBe('A');
  expect(await minutes()).toEqual([20]);
});
test('une action du minuteur en file ouvre sa transaction sans se bloquer', async () => {
  const timerActions = createQueue();
  await Promise.all([
    timerActions(() => startTimer(db, book, now)),
    timerActions(() => finishTimer(db, 30, now)),
    addReading(db, book, '2026-12-17', 10, now),
  ]);
  expect((await minutes()).sort()).toEqual([10, 30]);
  expect(await getTimer(db)).toBeNull();
});
test('une file par base : l’une n’attend pas l’autre', async () => {
  let release = () => {};
  const slow = inTransaction(db, () => new Promise<void>((resolve) => (release = resolve)));
  const other = await openTestDb();
  await inTransaction(other, async () => {});
  release();
  await slow;
});
