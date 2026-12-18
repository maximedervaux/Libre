import { addBook, setStatus } from '../books/books';
import { saveNote } from '../notes/notes';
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

async function readOn(days: string[]): Promise<void> {
  const id = await book();
  for (const day of days) await addReading(db, id, day, 5, now);
}

test('Sept sur sept : six jours non, sept oui', async () => {
  await readOn(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
  expect(await has('sevenDays')).toBe(false);
  await readOn(['2026-12-07']);
  expect(await has('sevenDays')).toBe(true);
});

test('Sept sur sept : un trou casse la série', async () => {
  await readOn([
    '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05', '2026-12-06', '2026-12-07',
    '2026-12-08', '2026-12-09', '2026-12-10',
  ]);
  expect(await has('sevenDays')).toBe(false);
});

test('Sept sur sept : plusieurs temps le même jour comptent pour un jour', async () => {
  await readOn(['2026-12-01', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
  expect(await has('sevenDays')).toBe(false);
});

test('Sept sur sept : à cheval sur deux mois', async () => {
  await readOn(['2026-01-28', '2026-01-29', '2026-01-30', '2026-01-31', '2026-02-01', '2026-02-02', '2026-02-03']);
  expect(await has('sevenDays')).toBe(true);
});

test('Sept sur sept : à cheval sur le changement d’heure', async () => {
  await readOn(['2026-03-26', '2026-03-27', '2026-03-28', '2026-03-29', '2026-03-30', '2026-03-31', '2026-04-01']);
  expect(await has('sevenDays')).toBe(true);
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

test('Plume : neuf notes et un repère sans texte non, dix notes oui', async () => {
  const id = await book();
  for (let i = 1; i <= 9; i++) await saveNote(db, { bookId: id, text: `n${i}`, page: '', chapter: '' }, now);
  await saveNote(db, { bookId: id, text: '', page: '12', chapter: '' }, now);
  expect(await has('quill')).toBe(false);
  await saveNote(db, { bookId: id, text: 'n10', page: '', chapter: '' }, now);
  expect(await has('quill')).toBe(true);
});

test('Plume : un texte fait d’espaces, venu d’un import, n’est pas une note', async () => {
  const id = await book();
  for (let i = 1; i <= 9; i++) await saveNote(db, { bookId: id, text: `n${i}`, page: '', chapter: '' }, now);
  await db.runAsync(
    "INSERT INTO notes (bookId, text, page, createdAt, updatedAt) VALUES (?, '   ', 3, ?, ?)",
    id, now.toISOString(), now.toISOString(),
  );
  expect(await has('quill')).toBe(false);
});

test('Rat de bibliothèque : neuf livres terminés non, dix oui', async () => {
  for (let i = 0; i < 9; i++) await setStatus(db, await book(), 'finished', now);
  expect(await has('bookworm')).toBe(false);
  await setStatus(db, await book(), 'finished', now);
  expect(await has('bookworm')).toBe(true);
});

test('Cent heures : 5 999 minutes non, 6 000 oui', async () => {
  const id = await book();
  for (let i = 1; i <= 4; i++) await addReading(db, id, `2026-11-0${i}`, 1440, now);
  await addReading(db, id, '2026-11-05', 239, now);
  expect(await has('hundredHours')).toBe(false);
  await addReading(db, id, '2026-11-06', 1, now);
  expect(await has('hundredHours')).toBe(true);
});

test('Sept sur sept : des jours après aujourd’hui ne comptent pas', async () => {
  await readOn(['2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21']);
  expect(await has('sevenDays')).toBe(false);
});
