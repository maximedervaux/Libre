import { addBook, deleteBook, setStatus, updateBook } from '../books/books';
import { setCurrentPage } from '../notes/progress';
import { listReadings } from '../readings/readings';
import type { Db } from '../shared/db';
import { openTestDb } from '../test/openTestDb';
import { loadSession } from './session';
import { startTimer } from './timer';
import { createTimerActions, type Outcome } from './timerActions';

const mockPhone = {
  present: true,
  granted: false,
  pending: [] as { action: string; at: number }[],
  shown: jest.fn<void, [object]>(),
  hidden: jest.fn<void, []>(),
  asked: jest.fn<void, []>(),
};
jest.mock('./lockScreen', () => ({
  get hasLockScreen() {
    return mockPhone.present;
  },
  showLockScreen: (session: object) => mockPhone.shown(session),
  hideLockScreen: () => mockPhone.hidden(),
  takeLockScreenActions: () => mockPhone.pending.splice(0),
  requestLockScreenPermission: async () => {
    mockPhone.asked();
    return mockPhone.granted;
  },
}));

const MINUTE = 60_000;
const at = (time: string) => new Date(`2026-12-17T${time}Z`);
const clock = (time: string) => jest.setSystemTime(at(time));
const press = (action: string, time: string) =>
  mockPhone.pending.push({ action, at: at(time).getTime() });
/** Lets the permission, asked without waiting, get its answer. */
const settle = async () => {
  for (let i = 0; i < 50; i++) await Promise.resolve();
};

let db: Db;
let book: string;
let outcomes: Outcome[];
const last = () => outcomes.at(-1)!;
const open = (on: Db = db) => createTimerActions(on, (outcome) => outcomes.push(outcome));

beforeEach(async () => {
  jest.useFakeTimers({ now: at('10:00:00') });
  jest.clearAllMocks();
  Object.assign(mockPhone, { present: true, granted: false, pending: [] });
  outcomes = [];
  db = await openTestDb();
  book = (await addBook(db, { title: 'Dune', author: '', genre: null, isbn: '' }, at('08:00:00'))).id;
});
afterEach(() => jest.useRealTimers());

test('la notification suit chaque action faite dans l’app', async () => {
  const actions = open();
  await actions.start(book);
  expect(mockPhone.shown).toHaveBeenLastCalledWith({
    title: 'Dune', startedAtMs: at('10:00:00').getTime(), elapsedMs: 0, running: true,
  });
  clock('10:05:00');
  await actions.pause();
  expect(mockPhone.shown).toHaveBeenLastCalledWith(
    expect.objectContaining({ elapsedMs: 5 * MINUTE, running: false }),
  );
  await actions.resume();
  expect(mockPhone.shown).toHaveBeenLastCalledWith(expect.objectContaining({ running: true }));
  expect(mockPhone.hidden).not.toHaveBeenCalled();
  await actions.finish(5);
  expect(mockPhone.hidden).toHaveBeenCalledTimes(1);
});
test('livre renommé, puis séance annulée, puis livre supprimé', async () => {
  const actions = open();
  await actions.start(book);
  await updateBook(db, book, { title: 'Dune II', author: '', genre: null });
  await actions.reload();
  expect(mockPhone.shown).toHaveBeenLastCalledWith(expect.objectContaining({ title: 'Dune II' }));
  await actions.discard(last().timer!.startedAt);
  expect(mockPhone.hidden).toHaveBeenCalledTimes(1);
  await actions.start(book);
  await deleteBook(db, book);
  await actions.reload();
  expect(mockPhone.hidden).toHaveBeenCalledTimes(2);
});
test('au lancement : une séance remet la notification, aucune séance la retire', async () => {
  await open().reload();
  expect(mockPhone.hidden).toHaveBeenCalledTimes(1);
  await startTimer(db, book, at('10:00:00'));
  await open().reload();
  expect(mockPhone.shown).toHaveBeenCalledTimes(1);
});
test('les appuis sont appliqués avant tout affichage de la notification', async () => {
  await startTimer(db, book, at('10:00:00'));
  press('pause', '10:05:00');
  clock('10:40:00');
  await open().reload();
  expect(mockPhone.shown).toHaveBeenCalledTimes(1);
  expect(mockPhone.shown).toHaveBeenCalledWith(
    expect.objectContaining({ elapsedMs: 5 * MINUTE, running: false }),
  );
});
test('l’écran de fin lit le minuteur une fois les appuis appliqués', async () => {
  await startTimer(db, book, at('10:00:00'));
  press('pause', '10:05:00');
  press('finish', '10:39:59');
  clock('10:40:00');
  const actions = open();
  const [session] = await Promise.all([
    actions.latest().then((timer) => loadSession(db, timer, new Date())),
    actions.reload(),
  ]);
  expect(session).toMatchObject({ bookId: book, title: 'Dune', measured: 5 });
  expect(last().timer!.elapsedMs).toBe(5 * MINUTE);
});
test('sans appui, lire le minuteur ne prévient personne', async () => {
  await open().latest();
  expect(outcomes).toEqual([]); // the end screen reads again on each outcome: it would never stop
});
test('appui de la notification et bouton de l’app : l’heure de l’appui gagne', async () => {
  const actions = open();
  await actions.start(book);
  press('pause', '10:05:00');
  clock('10:40:00');
  await actions.pause();
  expect(last().timer!.elapsedMs).toBe(5 * MINUTE);
});
test('« Terminer » demande l’écran de fin une seule fois', async () => {
  const actions = open();
  await actions.start(book);
  clock('10:05:00');
  press('finish', '10:05:00');
  await actions.reload();
  expect(last().finishing).toBe(at('10:00:00').toISOString());
  await actions.endOpened();
  expect(last().finishing).toBeNull();
  await actions.reload();
  expect(last().finishing).toBeNull();
  press('finish', '10:05:01'); // the reader left the end screen, and asks again
  await actions.reload();
  expect(last().finishing).not.toBeNull();
});
test('« Terminer » oublié si la lecture a repris ou n’existe plus', async () => {
  const actions = open();
  await actions.start(book);
  press('finish', '10:05:00');
  press('resume', '10:06:00');
  await actions.reload();
  expect(last().finishing).toBeNull();
  press('finish', '10:07:00');
  await actions.reload();
  await actions.resume();
  expect(last().finishing).toBeNull();
  press('finish', '10:08:00');
  await actions.discard(last().timer!.startedAt);
  expect(last().finishing).toBeNull();
});
test('échec d’écriture : appuis gardés, notification intacte, réessai ensuite', async () => {
  await startTimer(db, book, at('10:00:00'));
  let full = true;
  const flaky: Db = {
    ...db,
    runAsync: async (sql, ...params) => {
      if (full) throw new Error('disque plein');
      return db.runAsync(sql, ...params);
    },
  };
  const actions = open(flaky);
  press('pause', '10:05:00');
  clock('10:40:00');
  await actions.reload();
  await expect(actions.latest()).rejects.toThrow('disque plein');
  await expect(actions.pause()).rejects.toThrow('disque plein');
  expect(mockPhone.shown).not.toHaveBeenCalled();
  full = false;
  press('resume', '10:39:00');
  // Another provider, as after « Réessayer »: the presses are not lost with the first one.
  await open(flaky).reload();
  expect(last().timer!.elapsedMs).toBe(5 * MINUTE);
  expect(last().timer!.runningSince).toBe(at('10:39:00').toISOString());
});
test('autorisation : demandée au premier « Lire » seulement, notification remise si accordée', async () => {
  mockPhone.granted = true;
  const actions = open();
  await actions.reload();
  await actions.start(book);
  await settle();
  expect(mockPhone.asked).toHaveBeenCalledTimes(1);
  expect(mockPhone.shown).toHaveBeenCalledTimes(2);
  await actions.finish(5);
  await actions.start(book);
  await settle();
  expect(mockPhone.asked).toHaveBeenCalledTimes(1);
});
test('autorisation refusée : le minuteur marche, rien de plus', async () => {
  const actions = open();
  await actions.start(book);
  await settle();
  expect(mockPhone.asked).toHaveBeenCalledTimes(1);
  expect(mockPhone.shown).toHaveBeenCalledTimes(1);
  expect(last().timer!.bookId).toBe(book);
});
test('une notification en erreur ne gêne pas le minuteur', async () => {
  mockPhone.shown.mockImplementation(() => {
    throw new Error('service absent');
  });
  await expect(open().start(book)).resolves.toBeUndefined();
  expect(last().timer!.bookId).toBe(book);
  mockPhone.shown.mockReset();
});
test('sans le module (Expo Go, iPhone) : rien n’est demandé, affiché ni écrit', async () => {
  mockPhone.present = false;
  const actions = open();
  await actions.start(book);
  await settle();
  await actions.finish(5);
  expect(await listReadings(db, book)).toHaveLength(1);
  for (const call of [mockPhone.asked, mockPhone.shown, mockPhone.hidden]) {
    expect(call).not.toHaveBeenCalled();
  }
  expect(await db.getAllAsync('SELECT * FROM settings')).toEqual([]);
});
test('l’écran de fin rappelle la page où l’on était', async () => {
  const session = async () => loadSession(db, await open().latest(), new Date());
  await startTimer(db, book, at('10:00:00'));
  expect(await session()).toMatchObject({ currentPage: null });
  await setCurrentPage(db, book, 142, at('10:00:00'));
  expect(await session()).toMatchObject({ currentPage: 142 });
});
test('l’écran de fin : une page au-delà du total compte comme la dernière', async () => {
  await updateBook(db, book, { title: 'Dune', author: '', genre: null, pages: '380' });
  await setCurrentPage(db, book, 500, at('09:00:00'));
  await startTimer(db, book, at('10:00:00'));
  expect(await loadSession(db, await open().latest(), new Date())).toMatchObject({ currentPage: 380 });
});
test('l’écran de fin ne rappelle pas la page d’un livre terminé', async () => {
  await setCurrentPage(db, book, 142, at('09:00:00'));
  await setStatus(db, book, 'finished', at('09:30:00'));
  await startTimer(db, book, at('10:00:00'));
  expect(await loadSession(db, await open().latest(), new Date())).toMatchObject({ currentPage: null });
});
test('sans séance, l’écran de fin n’a rien à montrer', async () => {
  expect(await loadSession(db, null, new Date())).toBeNull();
});
