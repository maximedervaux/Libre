import { addBook, setStatus } from '../books/books';
import { addReading } from '../readings/readings';
import type { Db } from '../shared/db';
import { openTestDb } from '../test/openTestDb';
import { computeUnlocked } from './compute';

// TZ=Europe/Paris (npm test).
const now = new Date('2026-12-18T10:00:00Z');

let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

/** Straight in SQL: the ISBN checksum is not what is tested here. */
async function insertBook(id: string, extra = ''): Promise<void> {
  await db.runAsync(
    `INSERT INTO books (id, title, author, status, addedAt${extra ? ', overallRank' : ''})
     VALUES (?, 'T', '', 'toRead', ?${extra ? ', ?' : ''})`,
    ...(extra ? [id, now.toISOString(), Number(extra)] : [id, now.toISOString()]),
  );
}

async function book(): Promise<string> {
  return (await addBook(db, { title: 'Livre', author: '', genre: null, isbn: '' }, now)).id;
}

const has = async (id: string) => (await computeUnlocked(db, now)).has(id as never);

test('base vide : aucun succès', async () => {
  expect((await computeUnlocked(db, now)).size).toBe(0);
});

test('Première page : un livre suffit', async () => {
  await book();
  expect(await has('firstPage')).toBe(true);
  expect((await computeUnlocked(db, now)).size).toBe(1);
});

test.each([
  ['9782070368228', true],
  ['9791032305690', true],
  ['9791100000000', false],
  ['9790000000000', false],
  ['9780140449136', false],
])('Cocorico : %s → %s', async (id, expected) => {
  await insertBook(id);
  expect(await has('cocorico')).toBe(expected);
});

test('Cocorico : un identifiant local ne compte pas', async () => {
  await book();
  expect(await has('cocorico')).toBe(false);
});

test.each([
  ['22:59:59.999Z (23 h 59 à Paris)', '2026-12-17T22:59:59.999Z', true],
  ['22:30Z (23 h 30 à Paris)', '2026-12-17T22:30:00.000Z', true],
  ['22:00Z (23 h 00 à Paris, inclus)', '2026-12-17T22:00:00.000Z', true],
  ['21:59Z (22 h 59 à Paris)', '2026-12-17T21:59:00.000Z', false],
  ['02:59Z (3 h 59 à Paris)', '2026-12-18T02:59:00.000Z', true],
  ['03:00Z (4 h 00 à Paris, exclu)', '2026-12-18T03:00:00.000Z', false],
  ['21:30Z en été (23 h 30 à Paris)', '2026-07-17T21:30:00.000Z', true],
  ['22:30Z en été (0 h 30 à Paris)', '2026-07-17T22:30:00.000Z', true],
  ['02:00Z en été (4 h 00 à Paris, exclu)', '2026-07-18T02:00:00.000Z', false],
  ['midi', '2026-12-17T11:00:00.000Z', false],
])('Oiseau de nuit : temps ajouté à %s', async (_, createdAt, expected) => {
  await addReading(db, await book(), '2026-12-17', 10, new Date(createdAt));
  expect(await has('nightOwl')).toBe(expected);
});

test('Le mot de la fin : un livre terminé', async () => {
  const id = await book();
  await setStatus(db, id, 'reading', now);
  expect(await has('lastWord')).toBe(false);
  await setStatus(db, id, 'finished', now);
  expect(await has('lastWord')).toBe(true);
});

test('Jury populaire : deux livres classés non, trois oui', async () => {
  await insertBook('local-a-1', '1');
  await insertBook('local-a-2', '2');
  await insertBook('local-a-3');
  expect(await has('jury')).toBe(false);
  await db.runAsync("UPDATE books SET overallRank = 3 WHERE id = 'local-a-3'");
  expect(await has('jury')).toBe(true);
});

test('Jury populaire : un livre classé seulement dans son genre compte', async () => {
  await insertBook('local-b-1', '1');
  await insertBook('local-b-2', '2');
  await insertBook('local-b-3');
  await db.runAsync("UPDATE books SET genre = 'Roman', genreRank = 1 WHERE id = 'local-b-3'");
  expect(await has('jury')).toBe(true);
});

test('Rat de bibliothèque : neuf livres terminés non, dix oui', async () => {
  for (let i = 0; i < 9; i++) await setStatus(db, await book(), 'finished', now);
  expect(await has('bookworm')).toBe(false);
  await setStatus(db, await book(), 'finished', now);
  expect(await has('bookworm')).toBe(true);
});
