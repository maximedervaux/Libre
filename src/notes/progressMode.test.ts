import type { Db } from '../shared/db';
import { getSetting, setSetting } from '../shared/settings';
import { openTestDb } from '../test/openTestDb';
import { getProgressMode } from './progress';
import { createModeStore, toggleAction } from './progressMode';

let db: Db;
let shown: string[];
let store: ReturnType<typeof createModeStore>;
beforeEach(async () => {
  db = await openTestDb();
  shown = [];
  store = createModeStore(db, (mode) => shown.push(mode));
});
afterEach(() => jest.restoreAllMocks());

/** What the next launch of the app shows. */
async function afterRestart() {
  const modes: string[] = [];
  await createModeStore(db, (mode) => modes.push(mode)).load();
  return modes;
}

test('en pages au départ, puis le choix survit au redémarrage', async () => {
  await store.load();
  await store.toggle();
  expect(shown).toEqual(['pages', 'percent']);
  expect(await afterRestart()).toEqual(['percent']);
  await store.toggle();
  expect(shown).toEqual(['pages', 'percent', 'pages']);
  expect(await afterRestart()).toEqual(['pages']);
  expect(await getSetting(db, 'progressMode')).toBeNull();
});

test('la bascule se voit tout de suite, avant l’écriture', async () => {
  await store.load();
  const written = store.toggle();
  expect(shown).toEqual(['pages', 'percent']);
  await written;
});

test.each([2, 3, 5])('%i appuis rapprochés : l’écran et le réglage sont d’accord', async (count) => {
  await store.load();
  // The first write is the slowest.
  const run = db.runAsync.bind(db);
  jest.spyOn(db, 'runAsync').mockImplementationOnce(async (...args) => {
    await new Promise((resolve) => setTimeout(resolve, 20));
    return run(...args);
  });
  await Promise.all(Array.from({ length: count }, () => store.toggle()));
  expect(shown).toHaveLength(count + 1);
  expect(shown.at(-1)).toBe(count % 2 === 0 ? 'pages' : 'percent');
  expect(await getProgressMode(db)).toBe(shown.at(-1));
});

test('écriture refusée : l’écran revient au choix enregistré, et l’appelant le sait', async () => {
  await store.load();
  jest.spyOn(db, 'runAsync').mockRejectedValueOnce(new Error('disque plein'));
  await expect(store.toggle()).rejects.toThrow('disque plein');
  expect(shown).toEqual(['pages', 'percent', 'pages']);
  await store.toggle();
  expect(await getProgressMode(db)).toBe('percent');
});

test('premier de deux appuis refusé : le second garde la main', async () => {
  await store.load();
  jest.spyOn(db, 'runAsync').mockRejectedValueOnce(new Error('disque plein'));
  const first = store.toggle();
  const second = store.toggle();
  await expect(first).rejects.toThrow();
  await second;
  expect(shown).toEqual(['pages', 'percent', 'pages']);
  expect(await getProgressMode(db)).toBe('pages');
});

test('réglage illisible : en pages, sans erreur ; avant la lecture, un appui ne fait rien', async () => {
  await setSetting(db, 'progressMode', 'percent');
  await store.toggle();
  expect(shown).toEqual([]);
  jest.spyOn(db, 'getFirstAsync').mockRejectedValueOnce(new Error('illisible'));
  await store.load();
  expect(shown).toEqual(['pages']);
});

test('l’action du lecteur d’écran nomme l’autre affichage', () => {
  expect(toggleAction('pages')).toEqual({ name: 'longpress', label: 'Afficher en pourcentage' });
  expect(toggleAction('percent')).toEqual({ name: 'longpress', label: 'Afficher en pages' });
});
