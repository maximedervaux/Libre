import type { Db } from '../shared/db';
import { openTestDb } from '../test/openTestDb';
import { ACHIEVEMENTS, type AchievementId } from './catalog';
import { computeUnlocked } from './compute';

// The achievements added after the first nine. TZ=Europe/Paris (npm test).
const now = new Date('2026-12-18T10:00:00Z');

let db: Db;
let added = 0;
beforeEach(async () => {
  db = await openTestDb();
});

const has = async (id: AchievementId) => (await computeUnlocked(db, now)).has(id);

type Row = {
  status?: string; author?: string; genre?: string | null; pages?: number | null;
  finishedAt?: string | null; rank?: number | null;
};

async function books(count: number, row: Row = {}): Promise<void> {
  const { status = 'finished', author = '', genre = null, pages = null, finishedAt = null, rank = null } = row;
  for (let i = 0; i < count; i++) {
    await db.runAsync(
      `INSERT INTO books (id, title, author, genre, status, addedAt, pages, finishedAt, overallRank)
       VALUES (?, 'T', ?, ?, ?, ?, ?, ?, ?)`,
      `local-${added++}`, author, genre, status, now.toISOString(), pages, finishedAt, rank,
    );
  }
}

async function read(date: string, minutes = 5, createdAt = now.toISOString()): Promise<void> {
  await db.runAsync(
    `INSERT INTO readings (bookId, date, minutes, createdAt)
     VALUES ((SELECT id FROM books LIMIT 1), ?, ?, ?)`, date, minutes, createdAt,
  );
}

async function notes(count: number, text = 'n'): Promise<void> {
  for (let i = 0; i < count; i++) {
    await db.runAsync(
      `INSERT INTO notes (bookId, text, createdAt, updatedAt)
       VALUES ((SELECT id FROM books LIMIT 1), ?, ?, ?)`, text, now.toISOString(), now.toISOString(),
    );
  }
}

test('le catalogue : aucun identifiant, nom ni récompense en double', () => {
  const given = ACHIEVEMENTS.map(({ reward }) => reward.id);
  expect(new Set(ACHIEVEMENTS.map(({ id }) => id)).size).toBe(ACHIEVEMENTS.length);
  expect(new Set(ACHIEVEMENTS.map(({ name }) => name)).size).toBe(ACHIEVEMENTS.length);
  expect(new Set(given).size).toBe(given.length);
});

test.each<[AchievementId, string, boolean]>([
  ['earlyBird', '2026-12-17T03:59:00.000Z', false],
  ['earlyBird', '2026-12-17T04:00:00.000Z', true],
  ['earlyBird', '2026-12-17T06:59:00.000Z', true],
  ['earlyBird', '2026-12-17T07:00:00.000Z', false],
  ['lunchBreak', '2026-12-17T10:59:00.000Z', false],
  ['lunchBreak', '2026-12-17T11:00:00.000Z', true],
  ['lunchBreak', '2026-12-17T12:59:00.000Z', true],
  ['lunchBreak', '2026-12-17T13:00:00.000Z', false],
])('%s : temps ajouté à %s (une heure de plus à Paris) → %s', async (id, createdAt, expected) => {
  await books(1);
  await read('2026-12-17', 5, createdAt);
  expect(await has(id)).toBe(expected);
});

test.each([
  ['samedi et dimanche', ['2026-12-12', '2026-12-13'], true],
  ['dimanche et lundi', ['2026-12-13', '2026-12-14'], false],
  ['un samedi, le dimanche d’après', ['2026-12-05', '2026-12-13'], false],
  ['à cheval sur deux mois', ['2026-10-31', '2026-11-01'], true],
  ['un week-end à venir', ['2026-12-19', '2026-12-20'], false],
])('Week-end à la page : %s', async (_, days, expected) => {
  await books(1);
  for (const day of days) await read(day);
  expect(await has('weekend')).toBe(expected);
});

test('Pris dans l’histoire : deux heures le même jour, en plusieurs fois', async () => {
  await books(1);
  await read('2026-12-10', 119);
  await read('2026-12-11', 60);
  expect(await has('twoHours')).toBe(false);
  await read('2026-12-10', 1);
  expect(await has('twoHours')).toBe(true);
});

test('Petit format et Pavé : le nombre de pages d’un livre terminé', async () => {
  await books(1, { pages: 100 });
  await books(1, { pages: 499 });
  await books(1, { pages: null });
  await books(1, { pages: 50, status: 'reading' });
  await books(1, { pages: 900, status: 'abandoned' });
  expect([await has('shortBook'), await has('brick')]).toEqual([false, false]);
  await books(1, { pages: 99 });
  await books(1, { pages: 500 });
  expect([await has('shortBook'), await has('brick')]).toEqual([true, true]);
});

test('Sans rancune : un livre abandonné', async () => {
  await books(1);
  expect(await has('noGrudge')).toBe(false);
  await books(1, { status: 'abandoned' });
  expect(await has('noGrudge')).toBe(true);
});

test('Fidèle : trois livres terminés du même auteur, un auteur inconnu ne compte pas', async () => {
  await books(3);
  await books(2, { author: 'Zola' });
  await books(1, { author: 'Zola', status: 'toRead' });
  expect(await has('faithful')).toBe(false);
  await books(1, { author: 'Zola' });
  expect(await has('faithful')).toBe(true);
});

test('Touche-à-tout : cinq genres, sans compter les livres sans genre', async () => {
  for (const genre of ['a', 'b', 'c', 'd', 'd', null]) await books(1, { genre });
  expect(await has('eclectic')).toBe(false);
  await books(1, { genre: 'e' });
  expect(await has('eclectic')).toBe(true);
});

test('Abonnement annuel : douze livres de la même année, à l’heure du téléphone', async () => {
  await books(11, { finishedAt: '2025-06-01T10:00:00.000Z' });
  await books(5);
  // Already 2026 in Paris.
  await books(1, { finishedAt: '2025-12-31T23:30:00.000Z' });
  expect(await has('twelveBooks')).toBe(false);
  await books(1, { finishedAt: '2025-12-31T22:30:00.000Z' });
  expect(await has('twelveBooks')).toBe(true);
});

/** One short of each, then the last one. */
const day = (i: number, step: number) =>
  new Date(Date.UTC(2026, 0, 1 + i * step)).toISOString().slice(0, 10);
test.each<[AchievementId, () => Promise<void>, () => Promise<void>]>([
  ['margin', () => notes(1, ' '), () => notes(1)],
  ['chronicler', () => notes(49), () => notes(1)],
  ['tenHours', () => read('2026-12-01', 599), () => read('2026-12-02', 1)],
  ['fiveHundredHours', () => read('2026-12-01', 29_999), () => read('2026-12-02', 1)],
  ['shelf', () => books(23), () => books(1)],
  ['library', () => books(98), () => books(1)],
  ['bibliovore', () => books(23), () => books(1)],
  ['hundredBooks', () => books(98), () => books(1)],
  ['critic', () => books(19, { rank: 1 }), () => books(1, { rank: 1 })],
  ['thirtyDays', async () => { for (let i = 0; i < 29; i++) await read(day(i, 1)); }, () => read(day(29, 1))],
  ['hundredDays', async () => { for (let i = 0; i < 99; i++) await read(day(i, 3)); }, () => read(day(99, 3))],
])('%s : juste avant non, à la limite oui', async (id, before, last) => {
  await books(1);
  await before();
  expect(await has(id)).toBe(false);
  await last();
  expect(await has(id)).toBe(true);
});
