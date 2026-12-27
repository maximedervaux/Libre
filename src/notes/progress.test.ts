import { addBook, getBook, updateBook } from '../books/books';
import type { Db } from '../shared/db';
import { setSetting } from '../shared/settings';
import { openTestDb } from '../test/openTestDb';
import { saveNote } from './notes';
import {
  formatProgress, getProgressMode, parsePage, progressOf, progressView, setCurrentPage,
} from './progress';

const now = new Date('2026-12-17T10:00:00Z');

let db: Db;
let bookId: string;
let otherId: string;
beforeEach(async () => {
  db = await openTestDb();
  const add = (title: string, pages: string) =>
    addBook(db, { title, author: '', genre: null, isbn: '', pages }, now);
  bookId = (await add('A', '380')).id;
  otherId = (await add('B', '')).id;
});

test('sans page, pas de progression', () => {
  expect(progressOf({ currentPage: null, pages: 380 })).toBeNull();
  expect(progressOf({ currentPage: null, pages: null })).toBeNull();
});
test('la page du livre, avec son total ou sans', () => {
  expect(progressOf({ currentPage: 142, pages: 380 })).toEqual({ page: 142, pages: 380 });
  expect(progressOf({ currentPage: 142, pages: null })).toEqual({ page: 142, pages: null });
});
test('la progression suit la page et le total enregistrés, pas les notes', async () => {
  const read = async () => progressOf((await getBook(db, otherId))!);
  await saveNote(db, { bookId: otherId, text: 'x', page: '80', chapter: '' }, now);
  expect(await read()).toBeNull();
  await setCurrentPage(db, otherId, 12, now);
  expect(await read()).toEqual({ page: 12, pages: null });
  await updateBook(db, otherId, { title: 'B', author: '', genre: null, pages: '90' });
  expect(await read()).toEqual({ page: 12, pages: 90 });
});

test.each([
  [142, 380, 'Page 142 sur 380', '37 %'],
  [380, 380, 'Page 380 sur 380', '100 %'],
  [379, 380, 'Page 379 sur 380', '99 %'],
  [500, 380, 'Page 380 sur 380', '100 %'], // beyond the end counts as the last page
  [1, 1, 'Page 1 sur 1', '100 %'],
  [1, 99_999, 'Page 1 sur 99999', '0 %'],
  [99_999, 1, 'Page 1 sur 1', '100 %'],
  [0, 380, 'Page 0 sur 380', '0 %'],
])('page %i sur %i : « %s », « %s »', (page, pages, inPages, inPercent) => {
  const ratio = Math.min(page, pages) / pages;
  const spoken = `${inPages}, ${inPercent}`;
  expect(formatProgress({ page, pages }, 'pages')).toEqual({ text: inPages, ratio, spoken });
  expect(formatProgress({ page, pages }, 'percent')).toEqual({ text: inPercent, ratio, spoken });
});
test('un pourcentage juste n’est pas arrondi en dessous', () => {
  // 29 / 100 * 100 is 28.999999999999996.
  for (let page = 0; page <= 100; page += 1) {
    expect(formatProgress({ page, pages: 100 }, 'percent').text).toBe(`${page} %`);
  }
});
test.each([null, 0])('sans total (%s) : la page seule, dans les deux modes', (pages) => {
  const alone = { text: 'Page 142', ratio: null, spoken: 'Page 142' };
  expect(formatProgress({ page: 142, pages }, 'pages')).toEqual(alone);
  expect(formatProgress({ page: 142, pages }, 'percent')).toEqual(alone);
});

test('à l’écran : les deux textes, « 37 % » insécable, la barre et le lecteur d’écran', () => {
  expect(progressView({ page: 142, pages: 380 })).toEqual({
    place: 'Page 142',
    inPages: 'Page 142 sur 380',
    inPercent: '37\u00A0%',
    ratio: 142 / 380,
    spoken: 'Page 142 sur 380, 37 %',
  });
});
test('à l’écran : sans nombre de pages, la page seule, sans barre', () => {
  expect(progressView({ page: 142, pages: null })).toEqual({
    place: 'Page 142', inPages: 'Page 142', inPercent: 'Page 142', ratio: null, spoken: 'Page 142',
  });
});
test('à l’écran : une page au-delà du total est la dernière partout, et rien sans page', () => {
  expect(progressView({ page: 500, pages: 380 })).toMatchObject({
    place: 'Page 380', inPages: 'Page 380 sur 380', ratio: 1,
  });
  expect(progressView(null)).toBeNull();
});

test('affichage : en pages par défaut ou si la valeur est inconnue', async () => {
  expect(await getProgressMode(db)).toBe('pages');
  await setSetting(db, 'progressMode', 'percent');
  expect(await getProgressMode(db)).toBe('percent');
  await setSetting(db, 'progressMode', 'autre');
  expect(await getProgressMode(db)).toBe('pages');
  await setSetting(db, 'progressMode', null);
  expect(await getProgressMode(db)).toBe('pages');
});

test.each([
  ['', null], ['  ', null], ['1', 1], [' 142 ', 142], ['99999', 99_999],
  ['0', undefined], ['100000', undefined], ['12a', undefined], ['1.5', undefined], ['-3', undefined], ['1e3', undefined],
])('page tapée %j : %s', (typed, page) => expect(parsePage(typed)).toBe(page));

test('la page s’écrit sur ce livre seulement, avec son instant, puis change', async () => {
  const later = new Date('2026-12-18T08:30:00Z');
  await setCurrentPage(db, bookId, 142, now);
  expect(await getBook(db, bookId)).toMatchObject({ currentPage: 142, pageAt: now.toISOString() });
  expect(await getBook(db, otherId)).toMatchObject({ currentPage: null, pageAt: null });
  await setCurrentPage(db, bookId, 80, later);
  expect(await getBook(db, bookId)).toMatchObject({ currentPage: 80, pageAt: later.toISOString() });
});
test('effacer la page efface aussi son instant', async () => {
  await setCurrentPage(db, bookId, 142, now);
  await setCurrentPage(db, bookId, null, now);
  expect(await getBook(db, bookId)).toMatchObject({ currentPage: null, pageAt: null });
});
test.each([142, null])('page %s d’un livre qui n’existe plus : refusée', async (page) => {
  await expect(setCurrentPage(db, 'inconnu', page, now)).rejects.toThrow('Ce livre n’existe plus.');
});
