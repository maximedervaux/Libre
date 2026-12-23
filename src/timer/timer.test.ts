import { addBook, deleteBook, getBook, setStatus } from '../books/books';
import { listReadings } from '../readings/readings';
import type { Db } from '../shared/db';
import { openTestDb } from '../test/openTestDb';
import {
  discardTimer, elapsed, finishTimer, formatElapsed, getTimer, pauseTimer, resumeTimer,
  sessionMinutes, startTimer,
} from './timer';

const at = (time: string) => new Date(`2026-12-17T${time}Z`);

let db: Db;
let book: string;
let other: string;
beforeEach(async () => {
  db = await openTestDb();
  const add = (title: string) =>
    addBook(db, { title, author: '', genre: null, isbn: '' }, at('08:00:00'));
  book = (await add('A')).id;
  other = (await add('B')).id;
});

test('les pauses ne comptent pas, la fermeture de l’app ne change rien', async () => {
  await startTimer(db, book, at('10:00:00'));
  await pauseTimer(db, at('10:20:00'));
  await pauseTimer(db, at('10:30:00')); // déjà en pause, sans effet
  expect(elapsed((await getTimer(db))!, at('11:00:00'))).toBe(20 * 60_000);
  await resumeTimer(db, at('11:00:00'));
  await resumeTimer(db, at('11:05:00')); // déjà lancé, sans effet
  expect(elapsed((await getTimer(db))!, at('11:10:00'))).toBe(30 * 60_000);
});
test('un seul minuteur à la fois', async () => {
  await startTimer(db, book, at('10:00:00'));
  await expect(startTimer(db, other, at('10:01:00'))).rejects.toThrow('Une lecture est déjà en cours.');
  expect((await getTimer(db))!.bookId).toBe(book);
});
test('double tap sur « Lire » : un seul départ, l’heure du premier', async () => {
  const taps = await Promise.allSettled([
    startTimer(db, book, at('10:00:00')),
    startTimer(db, book, at('10:00:01')),
  ]);
  expect(taps.map((tap) => tap.status)).toEqual(['fulfilled', 'rejected']);
  expect((await getTimer(db))!.startedAt).toBe('2026-12-17T10:00:00.000Z');
});
test('horloge reculée : jamais négatif', async () => {
  await startTimer(db, book, at('10:00:00'));
  expect(elapsed((await getTimer(db))!, at('09:00:00'))).toBe(0);
});
test('horloge reculée après une pause : le temps déjà lu est gardé', async () => {
  await startTimer(db, book, at('10:00:00'));
  await pauseTimer(db, at('10:20:00'));
  await resumeTimer(db, at('10:30:00'));
  expect(elapsed((await getTimer(db))!, at('09:00:00'))).toBe(20 * 60_000);
  await pauseTimer(db, at('09:00:00'));
  expect((await getTimer(db))!.elapsedMs).toBe(20 * 60_000);
});
test('durée proposée, entre 1 minute et 24 heures', () =>
  expect([0, 20_000, 25 * 60_000 + 40_000, 30 * 3_600_000].map(sessionMinutes)).toEqual([1, 1, 26, 1440]));
test('durée affichée', () =>
  expect([0, 65_999, 3_599_999, 3_600_000, 36_061_000].map(formatElapsed)).toEqual([
    '00:00', '01:05', '59:59', '1:00:00', '10:01:01',
  ]));
test('la séance compte pour le jour local où elle a commencé', async () => {
  await startTimer(db, book, at('22:50:00')); // 23 h 50 à Paris
  await finishTimer(db, 40, at('23:30:00')); // 0 h 30 le lendemain
  expect(await listReadings(db, book)).toMatchObject([{ date: '2026-12-17', minutes: 40 }]);
  expect(await getTimer(db)).toBeNull();
  expect((await getBook(db, book))!.status).toBe('reading');
});
test('double tap sur « Enregistrer » : une seule lecture', async () => {
  await startTimer(db, book, at('10:00:00'));
  await finishTimer(db, 30, at('10:30:00'));
  await expect(finishTimer(db, 30, at('10:30:00'))).rejects.toThrow('Aucune lecture en cours.');
  expect(await listReadings(db, book)).toHaveLength(1);
});
test('enregistrement refusé : le minuteur reste', async () => {
  await startTimer(db, book, at('10:00:00'));
  await expect(finishTimer(db, 0, at('10:30:00'))).rejects.toThrow();
  expect((await getTimer(db))!.bookId).toBe(book);
  expect(await listReadings(db, book)).toEqual([]);
});
test('terminer une séance reprend un livre abandonné', async () => {
  await setStatus(db, book, 'abandoned', at('10:00:00'));
  await startTimer(db, book, at('10:00:00'));
  expect((await getBook(db, book))!.status).toBe('abandoned');
  await finishTimer(db, 10, at('10:10:00'));
  expect((await getBook(db, book))!.status).toBe('reading');
});

test('abandonner n’enregistre rien', async () => {
  await startTimer(db, book, at('10:00:00'));
  await discardTimer(db, at('10:00:00').toISOString());
  expect(await getTimer(db)).toBeNull();
  expect(await listReadings(db, book)).toEqual([]);
});
test('abandonner ne touche pas un minuteur lancé depuis', async () => {
  await startTimer(db, book, at('10:00:00'));
  const seen = (await getTimer(db))!.startedAt;
  await finishTimer(db, 5, at('10:05:00'));
  await startTimer(db, other, at('10:06:00'));
  await discardTimer(db, seen);
  expect((await getTimer(db))!.bookId).toBe(other);
});
test('supprimer le livre arrête son minuteur', async () => {
  await startTimer(db, book, at('10:00:00'));
  await deleteBook(db, book);
  expect(await getTimer(db)).toBeNull();
});
