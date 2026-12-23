import { addBook, getBook, setStatus } from '../books/books';
import type { Db } from '../shared/db';
import { openTestDb } from '../test/openTestDb';
import { addReading, deleteReading, listReadings } from './readings';

const now = new Date('2026-12-17T10:00:00Z');

let db: Db;
let a: string;
let b: string;
beforeEach(async () => {
  db = await openTestDb();
  a = (await addBook(db, { title: 'A', author: '', genre: null, isbn: '' }, now)).id;
  b = (await addBook(db, { title: 'B', author: '', genre: null, isbn: '' }, now)).id;
});

test('historique du plus récent au plus ancien, par livre', async () => {
  await addReading(db, a, '2026-12-15', 20, now);
  await addReading(db, a, '2026-12-17', 30, now);
  await addReading(db, a, '2026-12-17', 5, now);
  await addReading(db, b, '2026-12-16', 60, now);
  expect((await listReadings(db, a)).map((r) => r.minutes)).toEqual([5, 30, 20]);
  await deleteReading(db, (await listReadings(db, a))[0]!.id);
  expect(await listReadings(db, a)).toHaveLength(2);
});

test('lire un livre « à lire » le passe « en cours », un livre terminé le reste', async () => {
  await setStatus(db, b, 'finished', now);
  for (const id of [a, b]) await addReading(db, id, '2026-12-17', 10, now);
  expect((await getBook(db, a))!.status).toBe('reading');
  expect((await getBook(db, b))!.status).toBe('finished');
});

test('lire un livre abandonné le reprend : il passe « en cours »', async () => {
  await setStatus(db, a, 'abandoned', now);
  await addReading(db, a, '2026-12-17', 10, now);
  expect((await getBook(db, a))!.status).toBe('reading');
});

test('livre inconnu : refusé, rien n’est enregistré', async () => {
  await expect(addReading(db, 'inconnu', '2026-12-17', 10, now)).rejects.toThrow('FOREIGN KEY');
  expect(await listReadings(db, 'inconnu')).toEqual([]);
});
