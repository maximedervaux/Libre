import { addBook } from '../books/books';
import type { Db } from '../shared/db';
import { openTestDb } from '../test/openTestDb';
import { applyLockScreenActions } from './applyLockScreenActions';
import { discardTimer, elapsed, getTimer, pauseTimer, startTimer } from './timer';

const MINUTE = 60_000;
const at = (time: string) => new Date(`2026-12-17T${time}Z`);
const press = (action: 'pause' | 'resume' | 'finish', time: string) => ({
  action, at: at(time).getTime(),
});
const STARTED = at('10:00:00').toISOString();

let db: Db;
let book: string;
beforeEach(async () => {
  db = await openTestDb();
  book = (await addBook(db, { title: 'A', author: '', genre: null, isbn: '' }, at('08:00:00'))).id;
  await startTimer(db, book, at('10:00:00'));
});
const minutesAt = async (time: string) => elapsed((await getTimer(db))!, at(time)) / MINUTE;

test('pause à 10 h 05, vue à 10 h 40 : 5 minutes, pas 40', async () => {
  expect(await applyLockScreenActions(db, [press('pause', '10:05:00')])).toBeNull();
  expect(await minutesAt('10:40:00')).toBe(5);
});
test('pause puis reprise : seul le temps lu compte', async () => {
  await applyLockScreenActions(db, [press('pause', '10:05:00'), press('resume', '10:20:00')]);
  expect(await minutesAt('10:30:00')).toBe(15);
});
test('double pause et double reprise : la première compte', async () => {
  await applyLockScreenActions(db, [
    press('pause', '10:05:00'), press('pause', '10:09:00'),
    press('resume', '10:20:00'), press('resume', '10:25:00'),
  ]);
  expect(await minutesAt('10:30:00')).toBe(15);
});
test('« Terminer » met en pause et demande l’écran de fin de cette séance', async () => {
  expect(await applyLockScreenActions(db, [press('finish', '10:05:00')])).toBe(STARTED);
  expect(await minutesAt('10:40:00')).toBe(5);
});
test('« Terminer » pendant une pause demande aussi l’écran de fin', async () => {
  await pauseTimer(db, at('10:05:00'));
  expect(await applyLockScreenActions(db, [press('finish', '10:30:00')])).toBe(STARTED);
  expect(await minutesAt('10:40:00')).toBe(5);
});
test('« Terminer » puis « Reprendre » : la lecture continue, pas d’écran de fin', async () => {
  const presses = [press('finish', '10:05:00'), press('resume', '10:06:00')];
  expect(await applyLockScreenActions(db, presses)).toBeNull();
  expect(await minutesAt('10:16:00')).toBe(15);
});
test('« Terminer », reprise, puis pause : la pause ne demande pas l’écran de fin', async () => {
  const presses = [press('finish', '10:05:00'), press('resume', '10:06:00'), press('pause', '10:07:00')];
  expect(await applyLockScreenActions(db, presses)).toBeNull();
  expect(await minutesAt('10:40:00')).toBe(6);
});
test('sans séance, rien ne se passe', async () => {
  await discardTimer(db, STARTED);
  expect(await applyLockScreenActions(db, [press('resume', '10:05:00'), press('finish', '10:06:00')])).toBeNull();
  expect(await getTimer(db)).toBeNull();
});
test('appui d’avant le début de la séance : ignoré', async () => {
  expect(await applyLockScreenActions(db, [press('pause', '09:59:59'), press('finish', '09:59:59')])).toBeNull();
  expect(await minutesAt('10:10:00')).toBe(10);
});
test('horloge reculée depuis la reprise : la pause compte, sans durée négative', async () => {
  await applyLockScreenActions(db, [
    press('pause', '10:20:00'), press('resume', '10:30:00'), press('pause', '10:10:00'),
  ]);
  expect((await getTimer(db))!.runningSince).toBeNull();
  expect(await minutesAt('10:40:00')).toBe(20);
});
test('deux appuis à la même milliseconde gardent leur ordre', async () => {
  await applyLockScreenActions(db, [press('pause', '10:05:00'), press('resume', '10:05:00')]);
  expect(await minutesAt('10:10:00')).toBe(10);
  await applyLockScreenActions(db, [press('resume', '10:20:00'), press('pause', '10:20:00')]);
  expect(await minutesAt('10:40:00')).toBe(20);
});
test('la même file rejouée ne compte rien deux fois', async () => {
  const presses = [press('pause', '10:05:00'), press('resume', '10:10:00'), press('pause', '10:15:00')];
  await applyLockScreenActions(db, presses);
  expect(await minutesAt('10:40:00')).toBe(10);
  await applyLockScreenActions(db, presses);
  expect(await minutesAt('10:40:00')).toBe(10);
  // The phone may give them back together with a new one.
  await applyLockScreenActions(db, [...presses, press('resume', '10:50:00')]);
  expect(await minutesAt('10:55:00')).toBe(15);
});
test('un échec au milieu n’applique rien', async () => {
  const failing: Db = {
    ...db,
    runAsync: async (sql, ...params) => {
      if (sql.includes('runningSince IS NULL')) throw new Error('disque plein');
      return db.runAsync(sql, ...params);
    },
  };
  const presses = [press('pause', '10:05:00'), press('resume', '10:10:00')];
  await expect(applyLockScreenActions(failing, presses)).rejects.toThrow('disque plein');
  expect(await minutesAt('10:20:00')).toBe(20);
  await applyLockScreenActions(db, presses);
  expect(await minutesAt('10:20:00')).toBe(15);
});
