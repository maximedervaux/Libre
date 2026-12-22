import { addBook, deleteBook, setStatus } from '../books/books';
import { saveNote } from '../notes/notes';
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

test('livres en cours : le dernier lu ou annoté en premier', async () => {
  const [b, c, d] = [await add('B', at(1)), await add('C', at(2)), await add('D', at(3))];
  for (const book of [b, c, d]) await setStatus(db, book.id, 'reading', at(4));
  await addReading(db, b.id, '2026-12-01', 5, at(6));
  await saveNote(db, { bookId: c.id, text: '', page: '12', chapter: '' }, at(5));
  const current = await listCurrentBooks(db);
  expect(current.map(({ book, bookmark }) => [book.title, bookmark?.page])).toEqual(
    [['B', undefined], ['C', 12], ['D', undefined]],
  );
});

test('livres en cours : leur progression, lue en base seulement si le repère n’a pas de page', async () => {
  const books: [string, string, string[], string?][] = [
    // title, pages, pages of its notes, chapter of a last note
    ['Sans total', '', ['142']],
    ['Sans note', '380', []],
    ['Page', '380', ['200', '142']],
    ['Chapitre', '380', ['142'], '12'],
  ];
  for (const [title, pages, notes, chapter] of books) {
    const book = await addBook(db, { title, author: '', genre: null, isbn: '', pages }, now);
    await setStatus(db, book.id, 'reading', now);
    for (const page of notes) await saveNote(db, { bookId: book.id, text: '', page, chapter: '' }, now);
    if (chapter) await saveNote(db, { bookId: book.id, text: '', page: '', chapter }, now);
  }
  const reads = jest.spyOn(db, 'getFirstAsync');
  const current = await listCurrentBooks(db);
  expect(Object.fromEntries(current.map(({ book, progress }) => [book.title, progress]))).toEqual({
    'Sans total': null,
    'Sans note': null,
    Page: { page: 142, pages: 380 },
    Chapitre: { page: 142, pages: 380 },
  });
  expect(reads).toHaveBeenCalledTimes(4 + 1); // one bookmark per book, one progress
});
