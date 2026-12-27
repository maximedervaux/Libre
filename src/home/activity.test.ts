import { addBook, deleteBook, setStatus } from '../books/books';
import { saveNote } from '../notes/notes';
import { setCurrentPage } from '../notes/progress';
import { removeFromRanking, saveRanking } from '../ranking/ranking';
import { addReading } from '../readings/readings';
import type { Db } from '../shared/db';
import { openTestDb } from '../test/openTestDb';
import { activityLabel, listActivity, listCurrentBooks } from './activity';

const at = (hour: number) => new Date(`2026-12-17T${String(hour).padStart(2, '0')}:00:00Z`);
const now = at(13);
const overall = { kind: 'overall' } as const;

let db: Db;
let id: string;

function add(title: string, when: Date) {
  return addBook(db, { title, author: '', genre: null, isbn: '' }, when);
}

/** Ajout, note, lecture, terminé, classé. */
async function goThrough(hours: [number, number, number, number, number]) {
  const [added, noted, read, finished, ranked] = hours;
  id = (await add('A', at(added))).id;
  await saveNote(db, { bookId: id, text: 'Mots', page: '', chapter: '' }, at(noted));
  await addReading(db, id, '2026-12-17', 25, at(read));
  await setStatus(db, id, 'finished', at(finished));
  await saveRanking(db, overall, [id], at(ranked));
}

beforeEach(async () => {
  db = await openTestDb();
  await goThrough([8, 9, 10, 11, 12]);
});

test('dernières actions, la plus récente en premier', async () => {
  const activity = await listActivity(db);
  expect(activity.map((x) => x.kind)).toEqual(['ranked', 'finished', 'reading', 'note', 'added']);
  expect(activity[2]).toEqual({
    kind: 'reading', bookId: id, title: 'A', at: at(10).toISOString(), minutes: 25,
  });
  expect(activity.map(activityLabel)).toEqual(
    ['Classé', 'Terminé', '25 min de lecture', 'Note', 'Ajouté'],
  );
});

test('au même instant, l’action la plus avancée en premier', async () => {
  await deleteBook(db, id);
  await goThrough([8, 8, 8, 8, 8]);
  expect((await listActivity(db)).map((x) => x.kind)).toEqual(['ranked', 'finished', 'reading', 'note', 'added']);
});

test('dix actions au plus, celles d’un livre supprimé disparaissent', async () => {
  for (let i = 0; i < 12; i++) await addReading(db, id, '2026-12-17', 5, now);
  expect(await listActivity(db)).toHaveLength(10);
  await deleteBook(db, id);
  expect(await listActivity(db)).toEqual([]);
});

test('un livre retiré du classement n’y est plus « classé »', async () => {
  await removeFromRanking(db, overall, id);
  expect((await listActivity(db)).map((x) => x.kind)).toEqual(['finished', 'reading', 'note', 'added']);
});

async function addCurrent(title: string, when: Date, pages = '') {
  const book = await addBook(db, { title, author: '', genre: null, isbn: '', pages }, when);
  await setStatus(db, book.id, 'reading', when);
  return book.id;
}
const currentTitles = async () => (await listCurrentBooks(db)).map(({ book }) => book.title);

test('livres en cours : le dernier lu ou annoté en premier', async () => {
  const [b, c] = [await addCurrent('B', at(1)), await addCurrent('C', at(2)), await addCurrent('D', at(3))];
  await addReading(db, b, '2026-12-01', 5, at(6));
  await saveNote(db, { bookId: c, text: 'Mots', page: '', chapter: '' }, at(5));
  expect(await currentTitles()).toEqual(['B', 'C', 'D']);
});

test('livres en cours : changer de page fait passer devant un livre lu plus tôt', async () => {
  const [b, c] = [await addCurrent('B', at(1)), await addCurrent('C', at(2))];
  await addReading(db, b, '2026-12-17', 5, at(6));
  expect(await currentTitles()).toEqual(['B', 'C']);
  await setCurrentPage(db, c, 142, at(7));
  expect(await currentTitles()).toEqual(['C', 'B']);
  await addReading(db, b, '2026-12-17', 5, at(8));
  expect(await currentTitles()).toEqual(['B', 'C']);
});

test('changer de page n’apparaît pas dans l’activité', async () => {
  const before = await listActivity(db);
  await setCurrentPage(db, id, 142, now);
  expect(await listActivity(db)).toEqual(before);
});

test('livres en cours : leur progression, avec ou sans nombre de pages', async () => {
  await addCurrent('Sans page', now, '380');
  await setCurrentPage(db, await addCurrent('Sans total', now), 12, now);
  await setCurrentPage(db, await addCurrent('Les deux', now, '380'), 142, now);
  const current = await listCurrentBooks(db);
  expect(Object.fromEntries(current.map(({ book, progress }) => [book.title, progress]))).toEqual({
    'Sans page': null,
    'Sans total': { page: 12, pages: null },
    'Les deux': { page: 142, pages: 380 },
  });
});
