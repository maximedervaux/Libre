import { addBook } from '../books/books';
import { createBackup } from '../backup/createBackup';
import { parseBackup } from '../backup/parseBackup';
import { restoreBackup } from '../backup/restoreBackup';
import { openTestDb } from '../test/openTestDb';
import type { Db } from './db';
import { getSetting, setSetting } from './settings';

const now = new Date('2026-12-18T10:00:00Z');

let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

test('une clé absente se lit null', async () => {
  expect(await getSetting(db, 'onboarded')).toBeNull();
});
test('une clé écrite se relit', async () => {
  await setSetting(db, 'onboarded', '1');
  expect(await getSetting(db, 'onboarded')).toBe('1');
  expect(await getSetting(db, 'celebrated')).toBeNull();
});
test('réécrire remplace la valeur', async () => {
  await setSetting(db, 'finishEdge', 'gilded');
  await setSetting(db, 'finishEdge', 'plain');
  expect(await getSetting(db, 'finishEdge')).toBe('plain');
});
test('null supprime la clé', async () => {
  await setSetting(db, 'finishRibbon', 'red');
  await setSetting(db, 'finishRibbon', null);
  expect(await getSetting(db, 'finishRibbon')).toBeNull();
  await setSetting(db, 'finishRibbon', null);
  expect(await getSetting(db, 'finishRibbon')).toBeNull();
});
test('la sauvegarde ne contient pas les réglages', async () => {
  await setSetting(db, 'onboarded', '1');
  await setSetting(db, 'celebrated', 'secret-réglage');
  await addBook(db, { title: 'Livre', author: 'Autrice', genre: null, isbn: '' }, now);
  const text = JSON.stringify(await createBackup(db, now));
  expect(text).not.toContain('onboarded');
  expect(text).not.toContain('secret-réglage');
  expect(text).not.toContain('settings');
});
test('un import ne touche pas aux réglages', async () => {
  const other = await openTestDb();
  await addBook(other, { title: 'Importé', author: '', genre: null, isbn: '' }, now);
  const backup = parseBackup(JSON.stringify(await createBackup(other, now)));
  await setSetting(db, 'onboarded', '1');
  await setSetting(db, 'finishRibbon', 'red');
  await restoreBackup(db, backup);
  expect(await getSetting(db, 'onboarded')).toBe('1');
  expect(await getSetting(db, 'finishRibbon')).toBe('red');
});
