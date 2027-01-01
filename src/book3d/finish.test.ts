import { ACHIEVEMENTS, type AchievementId } from '../achievements/catalog';
import type { Db } from '../shared/db';
import { getSetting, setSetting } from '../shared/settings';
import { openTestDb } from '../test/openTestDb';
import { chosenFinish, DEFAULT_FINISH, finishOptions, sameWorn, setFinish } from './finish';

let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

const none = new Set<AchievementId>();

test('rien de choisi : papier et aucun ruban', async () => {
  expect(await chosenFinish(db, none)).toEqual({ edge: 'paper', ribbon: 'none' });
  expect(DEFAULT_FINISH).toEqual({ edge: 'paper', ribbon: 'none' });
});

test('un choix débloqué est rendu', async () => {
  await setFinish(db, 'edge', 'marbled');
  await setFinish(db, 'ribbon', 'tricolor');
  const unlocked = new Set<AchievementId>(['lastWord', 'cocorico']);
  expect(await chosenFinish(db, unlocked)).toEqual({ edge: 'marbled', ribbon: 'tricolor' });
});

test('un choix qui n’est plus débloqué (import) revient au défaut, sans rien effacer', async () => {
  await setFinish(db, 'edge', 'gilded');
  await setFinish(db, 'ribbon', 'gold');
  // Another achievement unlocked does not unlock these two.
  expect(await chosenFinish(db, new Set(['firstPage']))).toEqual(DEFAULT_FINISH);
  // Unlocked again, the choice comes back.
  expect(await chosenFinish(db, new Set(['hundredHours', 'quill'])))
    .toEqual({ edge: 'gilded', ribbon: 'gold' });
});

test('une valeur inconnue en base revient au défaut', async () => {
  await setSetting(db, 'finishEdge', 'plain');
  await setSetting(db, 'finishRibbon', 'night');
  const all = new Set<AchievementId>(finishOptions('ribbon').map((option) => option.achievement));
  expect(await chosenFinish(db, all)).toEqual(DEFAULT_FINISH);
});

test('un ruban n’est pas une tranche', async () => {
  await setSetting(db, 'finishEdge', 'red');
  expect((await chosenFinish(db, new Set(['firstPage']))).edge).toBe('paper');
});

test('choisir le défaut retire le réglage', async () => {
  await setFinish(db, 'edge', 'blue');
  await setFinish(db, 'edge', 'paper');
  await setFinish(db, 'ribbon', 'none');
  expect(await getSetting(db, 'finishEdge')).toBeNull();
  expect(await getSetting(db, 'finishRibbon')).toBeNull();
});

test('les choix possibles, dans l’ordre du catalogue, avec leur succès', () => {
  expect(finishOptions('edge').map(({ id, achievement }) => [id, achievement])).toEqual([
    ['gingham', 'lunchBreak'], ['dawn', 'earlyBird'], ['marbled', 'lastWord'], ['mist', 'noGrudge'],
    ['blue', 'sevenDays'], ['brick', 'brick'], ['wood', 'shelf'], ['rainbow', 'eclectic'],
    ['black', 'bookworm'], ['forest', 'thirtyDays'], ['violet', 'chronicler'],
    ['gilded', 'hundredHours'], ['starry', 'library'], ['silver', 'fiveHundredHours'],
    ['opal', 'hundredBooks'],
  ]);
  expect(finishOptions('ribbon').map(({ id }) => id))
    .toEqual([
      'red', 'notebook', 'tricolor', 'midnight', 'sailor', 'ember', 'mint', 'sage', 'copper', 'gold',
      'pink', 'seasons', 'academy', 'corgi', 'imperial',
    ]);
});

test('sameWorn : rien de changé, ou la tranche, le ruban, un succès', () => {
  const worn = (edge: 'paper' | 'marbled', ribbon: 'none' | 'red', ids: AchievementId[]) => ({
    finish: { edge, ribbon }, unlocked: new Set(ids),
  });
  const [first, second] = ACHIEVEMENTS.map(({ id }) => id);
  if (!first || !second) throw new Error('catalog');
  expect(sameWorn(worn('paper', 'none', [first]), worn('paper', 'none', [first]))).toBe(true);
  expect(sameWorn(worn('paper', 'none', [first]), worn('marbled', 'none', [first]))).toBe(false);
  expect(sameWorn(worn('paper', 'none', [first]), worn('paper', 'red', [first]))).toBe(false);
  expect(sameWorn(worn('paper', 'none', [first]), worn('paper', 'none', [first, second]))).toBe(false);
  expect(sameWorn(worn('paper', 'none', [first]), worn('paper', 'none', [second]))).toBe(false);
});
