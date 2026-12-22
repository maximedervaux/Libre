import { addBook, setStatus } from '../books/books';
import { createBackup } from '../backup/createBackup';
import { parseBackup } from '../backup/parseBackup';
import { restoreBackup } from '../backup/restoreBackup';
import type { Db } from '../shared/db';
import { getSetting, setSetting } from '../shared/settings';
import { openTestDb } from '../test/openTestDb';
import { markAllCelebrated, markCelebrated, newlyUnlocked } from './celebrate';

const now = new Date('2026-12-18T10:00:00Z');

let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

async function book(target = db): Promise<string> {
  return (await addBook(target, { title: 'Livre', author: '', genre: null, isbn: '' }, now)).id;
}

const ids = async () => (await newlyUnlocked(db, now)).map((achievement) => achievement.id);

test('rien de débloqué : rien à célébrer', async () => {
  expect(await newlyUnlocked(db, now)).toEqual([]);
});

test('un premier livre : « Première page », avec ses textes, une seule fois', async () => {
  await book();
  const [first, ...rest] = await newlyUnlocked(db, now);
  expect(rest).toEqual([]);
  expect(first).toMatchObject({ name: 'Première page', reward: { kind: 'ribbon', id: 'red' } });
  await markCelebrated(db, ['firstPage']);
  expect(await ids()).toEqual([]);
});

test('plusieurs succès d’un coup : tous ensemble, dans l’ordre de la spec', async () => {
  await setStatus(db, await book(), 'finished', now);
  expect(await ids()).toEqual(['firstPage', 'lastWord']);
});

test('célébrer garde les succès déjà célébrés', async () => {
  await setStatus(db, await book(), 'finished', now);
  await markCelebrated(db, ['firstPage']);
  await markCelebrated(db, ['lastWord']);
  expect(await ids()).toEqual([]);
  expect(JSON.parse((await getSetting(db, 'celebrated'))!)).toEqual(['firstPage', 'lastWord']);
});

test('un réglage illisible ou inconnu compte comme vide, sans erreur', async () => {
  await book();
  for (const value of ['pas du json', '{"a":1}', '[1,"inconnu"]', 'null']) {
    await setSetting(db, 'celebrated', value);
    expect(await ids()).toEqual(['firstPage']);
  }
  await setSetting(db, 'celebrated', '["firstPage","inconnu",3]');
  expect(await ids()).toEqual([]);
});

test('après un import, ce qui est atteint n’est pas célébré de nouveau', async () => {
  const other = await openTestDb();
  await setStatus(other, await book(other), 'finished', now);
  await book();
  await markCelebrated(db, ['firstPage']);
  await restoreBackup(db, parseBackup(JSON.stringify(await createBackup(other, now))));
  await markAllCelebrated(db, now);
  expect(await ids()).toEqual([]);
  // What comes next is still celebrated.
  for (let i = 0; i < 9; i++) await setStatus(db, await book(), 'finished', now);
  expect(await ids()).toEqual(['bookworm']);
});

test('un succès reperdu puis regagné n’est pas célébré deux fois', async () => {
  const id = await book();
  await markCelebrated(db, ['firstPage']);
  await db.runAsync('DELETE FROM books WHERE id = ?', id);
  await markAllCelebrated(db, now);
  await book();
  expect(await ids()).toEqual([]);
});
