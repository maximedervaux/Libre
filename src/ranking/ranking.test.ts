import { addBook, getBook, setStatus, updateBook } from '../books/books';
import { addReading, listReadings } from '../readings/readings';
import type { Db } from '../shared/db';
import { openTestDb } from '../test/openTestDb';
import {
  listRankableGenres, listRanking, listUnranked, removeFromRanking, saveRanking, type Scope,
} from './ranking';

const now = new Date('2026-12-17T10:00:00Z');
const later = new Date('2026-12-18T10:00:00Z');
const overall: Scope = { kind: 'overall' };
const novels: Scope = { kind: 'genre', genre: 'Roman' };

let db: Db;
let a: string;
let b: string;
let c: string;
let d: string;
const order = async (scope: Scope) => (await listRanking(db, scope)).map((x) => x.id);
const add = async (title: string, genre: string | null) =>
  (await addBook(db, { title, author: '', genre, isbn: '' }, now)).id;

beforeEach(async () => {
  db = await openTestDb();
  [a, b, c, d] = [
    await add('A', 'Roman'), await add('B', 'Roman'), await add('C', 'Roman'), await add('D', 'Roman'),
  ];
  for (const id of [a, b, c]) await setStatus(db, id, 'finished', now);
  await setStatus(db, d, 'reading', now);
});

test('général et genre sont indépendants', async () => {
  await saveRanking(db, overall, [c, a, b], now);
  await saveRanking(db, novels, [a, c], now);
  expect(await order(overall)).toEqual([c, a, b]);
  expect(await order(novels)).toEqual([a, c]);
  expect((await listUnranked(db, novels)).map((x) => x.id)).toEqual([b]);
  expect(await listUnranked(db, overall)).toEqual([]);
});
test('un livre non terminé ne se classe pas', async () => {
  await expect(saveRanking(db, overall, [a, d], now)).rejects.toThrow('Seuls les livres terminés se classent.');
  expect(await order(overall)).toEqual([]);
});
test('retirer garde le livre et l’ordre des autres', async () => {
  await saveRanking(db, overall, [a, b, c], now);
  await removeFromRanking(db, overall, b);
  expect(await order(overall)).toEqual([a, c]);
  expect(await getBook(db, b)).not.toBeNull();
});
test('changer de genre quitte seulement l’ancien genre', async () => {
  for (const scope of [overall, novels]) await saveRanking(db, scope, [a, b], now);
  await updateBook(db, a, { title: 'A', author: '', genre: 'Essai' });
  expect(await order(novels)).toEqual([b]);
  expect(await order({ kind: 'genre', genre: 'Essai' })).toEqual([]);
  expect(await order(overall)).toEqual([a, b]);
});
test('reprendre un livre le retire de tous les classements', async () => {
  for (const scope of [overall, novels]) await saveRanking(db, scope, [a, b], now);
  await setStatus(db, a, 'reading', now);
  await setStatus(db, a, 'finished', now);
  expect(await order(overall)).toEqual([b]);
  expect(await order(novels)).toEqual([b]);
});

test('doublon, livre inconnu ou d’un autre genre : refusé, l’ordre reste', async () => {
  const essay = await add('E', 'Essai');
  await setStatus(db, essay, 'finished', now);
  for (const scope of [overall, novels]) await saveRanking(db, scope, [b, a], now);
  for (const scope of [overall, novels]) {
    await expect(saveRanking(db, scope, [a, b, a], now)).rejects.toThrow('Un livre ne se classe qu’une fois.');
    await expect(saveRanking(db, scope, [a, 'inconnu'], now)).rejects.toThrow('Ce livre n’existe plus.');
    expect(await order(scope)).toEqual([b, a]);
  }
  await expect(saveRanking(db, novels, [a, essay], now)).rejects.toThrow('Ce livre n’est pas du genre Roman.');
  expect(await order(novels)).toEqual([b, a]);
  expect((await getBook(db, essay))!.genreRank).toBeNull();
});
test('la liste enregistrée remplace l’ancienne : un livre absent n’est plus classé', async () => {
  await saveRanking(db, overall, [a, b, c], now);
  await saveRanking(db, overall, [c, a], now);
  expect(await order(overall)).toEqual([c, a]);
  expect((await listUnranked(db, overall)).map((x) => x.id)).toEqual([b]);
  await saveRanking(db, overall, [], now);
  expect(await order(overall)).toEqual([]);
});
test('la date de classement est celle de la première fois', async () => {
  await saveRanking(db, overall, [a, b], now);
  await saveRanking(db, overall, [b, c, a], later);
  await saveRanking(db, novels, [a], later);
  expect((await getBook(db, a))!.rankedAt).toBe(now.toISOString());
  expect((await getBook(db, c))!.rankedAt).toBe(later.toISOString());
});
test('un livre qui n’est plus classé oublie sa date, et en reprend une neuve', async () => {
  const rankedAt = async () => (await getBook(db, a))!.rankedAt;
  for (const scope of [overall, novels]) await saveRanking(db, scope, [a, b], now);
  await removeFromRanking(db, novels, a);
  expect(await rankedAt()).toBe(now.toISOString()); // encore dans le classement général
  await removeFromRanking(db, overall, a);
  expect(await rankedAt()).toBeNull();
  await saveRanking(db, overall, [a, b], later);
  expect(await rankedAt()).toBe(later.toISOString());
  await saveRanking(db, overall, [b], later);
  expect(await rankedAt()).toBeNull();
});
test('changer de genre oublie la date si le livre n’est plus classé nulle part', async () => {
  await saveRanking(db, novels, [a, b], now);
  await saveRanking(db, overall, [b], now);
  for (const id of [a, b]) await updateBook(db, id, { title: 'T', author: '', genre: 'Roman' });
  expect((await getBook(db, a))!.rankedAt).toBe(now.toISOString());
  for (const id of [a, b]) await updateBook(db, id, { title: 'T', author: '', genre: 'Essai' });
  expect((await getBook(db, a))!.rankedAt).toBeNull();
  expect((await getBook(db, b))!.rankedAt).toBe(now.toISOString());
});
test('date restée d’une ancienne sauvegarde : remplacée au classement suivant', async () => {
  await db.runAsync('UPDATE books SET rankedAt = ? WHERE id = ?', now.toISOString(), a);
  await saveRanking(db, overall, [a], later);
  expect((await getBook(db, a))!.rankedAt).toBe(later.toISOString());
});
test('glissements rapides : le dernier ordre gagne, même avec une autre écriture', async () => {
  await Promise.all([
    saveRanking(db, overall, [a, b, c], now),
    saveRanking(db, overall, [b, a, c], now),
    addReading(db, d, '2026-12-17', 10, now),
    saveRanking(db, overall, [c, b, a], now),
  ]);
  expect(await order(overall)).toEqual([c, b, a]);
  expect(await listReadings(db, d)).toHaveLength(1);
});
test('retirer juste après un glissement, sans attendre', async () => {
  await saveRanking(db, overall, [a, b, c], now);
  await Promise.all([
    saveRanking(db, overall, [c, b, a], now),
    removeFromRanking(db, overall, b),
  ]);
  expect(await order(overall)).toEqual([c, a]);
});
test('genres proposés : ceux d’un livre terminé, par ordre alphabétique', async () => {
  for (const genre of ['Voyage', 'Écologie', null]) await setStatus(db, await add('T', genre), 'finished', now);
  await add('U', 'Poésie');
  expect(await listRankableGenres(db)).toEqual(['Écologie', 'Roman', 'Voyage']);
});
