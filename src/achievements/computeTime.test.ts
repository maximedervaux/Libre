import { addBook } from '../books/books';
import { saveNote } from '../notes/notes';
import { addReading } from '../readings/readings';
import type { Db } from '../shared/db';
import { openTestDb } from '../test/openTestDb';
import { computeUnlocked } from './compute';

// The achievements counted over days and over time. TZ=Europe/Paris (npm test).
const now = new Date('2026-12-18T10:00:00Z');

let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

async function book(): Promise<string> {
  return (await addBook(db, { title: 'Livre', author: '', genre: null, isbn: '' }, now)).id;
}

const has = async (id: string) => (await computeUnlocked(db, now)).has(id as never);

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

test('Plume : neuf notes et un repère sans texte non, dix notes oui', async () => {
  const id = await book();
  for (let i = 1; i <= 9; i++) await saveNote(db, { bookId: id, text: `n${i}`, page: '', chapter: '' }, now);
  // Such a note can no longer be saved, but an old file may hold one.
  await db.runAsync(
    "INSERT INTO notes (bookId, text, page, createdAt, updatedAt) VALUES (?, '', 12, ?, ?)",
    id, now.toISOString(), now.toISOString(),
  );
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
