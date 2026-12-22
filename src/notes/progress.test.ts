import { addBook, updateBook } from '../books/books';
import type { Db } from '../shared/db';
import { setSetting } from '../shared/settings';
import { openTestDb } from '../test/openTestDb';
import { deleteNote, listNotes, saveNote } from './notes';
import { formatProgress, getProgress, getProgressMode, progressView } from './progress';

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

const addNote = (page: string, chapter = '', id = bookId) =>
  saveNote(db, { bookId: id, text: 'x', page, chapter }, now);

test('sans note avec une page, pas de progression', async () => {
  expect(await getProgress(db, bookId)).toBeNull();
  await addNote('');
  await addNote('', '12');
  expect(await getProgress(db, bookId)).toBeNull();
  expect(await getProgress(db, 'inconnu')).toBeNull();
});
test('la dernière note qui a une page compte, même si la page recule', async () => {
  await addNote('200');
  await addNote('142', '7');
  expect(await getProgress(db, bookId)).toEqual({ page: 142, pages: 380 });
});
test('une note plus récente sans page, ou avec un chapitre seul, est ignorée', async () => {
  await addNote('142');
  await addNote('', '12');
  await addNote('');
  expect(await getProgress(db, bookId)).toEqual({ page: 142, pages: 380 });
});
test('page effacée, puis note supprimée : la précédente reprend', async () => {
  for (const page of ['80', '100', '142']) await addNote(page);
  const [last, middle] = await listNotes(db, bookId);
  await saveNote(db, { id: last!.id, bookId, text: 'x', page: '', chapter: '' }, now);
  expect(await getProgress(db, bookId)).toEqual({ page: 100, pages: 380 });
  await deleteNote(db, middle!.id);
  expect(await getProgress(db, bookId)).toEqual({ page: 80, pages: 380 });
});
test('chaque livre a sa progression, avec le total du moment', async () => {
  await addNote('142');
  await addNote('12', '', otherId);
  expect(await getProgress(db, bookId)).toEqual({ page: 142, pages: 380 });
  expect(await getProgress(db, otherId)).toEqual({ page: 12, pages: null });
  await updateBook(db, otherId, { title: 'B', author: '', genre: null, pages: '90' });
  expect(await getProgress(db, otherId)).toEqual({ page: 12, pages: 90 });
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
    inPages: 'Page 142 sur 380',
    inPercent: '37\u00A0%',
    ratio: 142 / 380,
    spoken: 'Page 142 sur 380, 37 %',
  });
});
test('à l’écran : rien sans note avec une page, ni sans nombre de pages', () => {
  expect(progressView(null)).toBeNull();
  expect(progressView({ page: 142, pages: null })).toBeNull();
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
