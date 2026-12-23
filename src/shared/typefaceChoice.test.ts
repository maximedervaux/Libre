import { openTestDb } from '../test/openTestDb';
import type { Db } from './db';
import { getSetting, setSetting } from './settings';
import { createTypefaceChoice } from './typefaceChoice';

let db: Db;
let shown: boolean[];
let loadFont: jest.Mock<Promise<void>, []>;
let choice: ReturnType<typeof createTypefaceChoice>;
beforeEach(async () => {
  db = await openTestDb();
  shown = [];
  loadFont = jest.fn(async () => undefined);
  choice = createTypefaceChoice(db, loadFont, (dyslexic) => shown.push(dyslexic));
});
afterEach(() => jest.restoreAllMocks());

/** What the next launch shows. */
async function afterRestart() {
  const next: boolean[] = [];
  await createTypefaceChoice(db, loadFont, (dyslexic) => next.push(dyslexic)).load();
  return next;
}

test('police habituelle au départ, sans charger l’autre', async () => {
  await choice.load();
  expect(shown).toEqual([false]);
  expect(loadFont).not.toHaveBeenCalled();
});

test('cocher : la police est chargée avant de servir, et le choix survit au redémarrage', async () => {
  await choice.load();
  loadFont.mockImplementationOnce(async () => {
    expect(shown).toEqual([false]);
  });
  await choice.toggle();
  expect(shown).toEqual([false, true]);
  expect(await afterRestart()).toEqual([true]); // never the usual font first
  await choice.toggle();
  expect(shown).toEqual([false, true, false]);
  expect(await getSetting(db, 'dyslexicFont')).toBeNull();
});

test('au lancement, police impossible à charger : l’app s’affiche avec l’habituelle', async () => {
  await setSetting(db, 'dyslexicFont', '1');
  loadFont.mockRejectedValueOnce(new Error('fichier illisible'));
  await choice.load();
  expect(shown).toEqual([false]);
  // The choice is kept: the next launch tries again.
  expect(await afterRestart()).toEqual([true]);
});

test('réglage illisible : police habituelle, sans erreur', async () => {
  jest.spyOn(db, 'getFirstAsync').mockRejectedValueOnce(new Error('illisible'));
  await choice.load();
  expect(shown).toEqual([false]);
});

test('cocher sans pouvoir charger la police : rien ne change, et l’appelant le sait', async () => {
  await choice.load();
  loadFont.mockRejectedValueOnce(new Error('fichier illisible'));
  await expect(choice.toggle()).rejects.toThrow('fichier illisible');
  expect(shown).toEqual([false]);
  expect(await getSetting(db, 'dyslexicFont')).toBeNull();
  await choice.toggle();
  expect(shown).toEqual([false, true]);
});

test('écriture refusée : l’écran revient au choix enregistré', async () => {
  await choice.load();
  jest.spyOn(db, 'runAsync').mockRejectedValueOnce(new Error('disque plein'));
  await expect(choice.toggle()).rejects.toThrow('disque plein');
  expect(shown).toEqual([false, true, false]);
});

test.each([2, 3, 4])('%i appuis pendant le chargement : le dernier décide', async (count) => {
  await choice.load();
  loadFont.mockImplementation(() => new Promise((resolve) => setTimeout(resolve, 10)));
  await Promise.all(Array.from({ length: count }, () => choice.toggle()));
  expect(shown.at(-1)).toBe(count % 2 === 1);
  expect(await afterRestart()).toEqual([count % 2 === 1]);
});
