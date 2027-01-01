import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { computeUnlocked } from '../achievements/compute';
import { createBackup } from '../backup/createBackup';
import { parseBackup } from '../backup/parseBackup';
import { addBook, deleteBook, getBook, setStatus, updateBook } from '../books/books';
import { listActivity, listCurrentBooks } from '../home/activity';
import { listNotes, saveNote } from '../notes/notes';
import { listUnranked } from '../ranking/ranking';
import type { Db } from '../shared/db';
import { openTestDb } from '../test/openTestDb';
import { getTimer, startTimer } from '../timer/timer';
import { importBooks, newBooks } from './importBooks';
import type { ImportedBook } from './library';
import { readImportFile } from './readFile';
import { doneMessage, summarize } from './summary';

const now = new Date('2026-12-23T09:00:00Z');
const parse = (bytes: Uint8Array) => {
  const result = readImportFile(bytes, now);
  if ('problem' in result) throw new Error(result.problem);
  return result;
};
const sample = (name: string) => parse(new Uint8Array(readFileSync(join(__dirname, '../test/import', name))));
const HEADER = 'Title,Authors,ISBN/UID,Read Status,Date Added,Last Date Read,Review\n';
const lines = (text: string) => parse(new Uint8Array(Buffer.from(HEADER + text))).books;
const isbn = '9782070413119';

let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});
const count = async () => (await db.getAllAsync('SELECT id FROM books')).length;

test.each(['babelio.csv', 'goodreads.csv', 'storygraph.csv'])('%s deux fois : rien en double, rien de changé', async (name) => {
  const { books } = sample(name);
  expect(await importBooks(db, books)).toBe(books.length);
  const before = await createBackup(db, now);
  expect(await importBooks(db, sample(name).books)).toBe(0);
  expect(await createBackup(db, now)).toEqual(before);
  expect(parseBackup(JSON.stringify(before))).toEqual(before); // la sauvegarde s'importe
});
test('la critique devient une note, à la date de la lecture', async () => {
  await importBooks(db, sample('goodreads.csv').books);
  const notes = await listNotes(db, isbn);
  expect(notes.map(({ text, createdAt }) => [text.slice(0, 5), createdAt])).toEqual([
    ['Prêté', '2024-08-23T10:00:00.000Z'], ['Lent,', '2024-08-23T10:00:00.000Z']]);
  expect(await getBook(db, isbn)).toMatchObject({ pages: 528, genre: 'Roman', cover: null, overallRank: null });
});
test('un livre déjà présent ne change pas, ses notes non plus', async () => {
  await addBook(db, { title: 'Mon titre', author: 'Moi', genre: 'Essai', isbn }, now);
  await saveNote(db, { bookId: isbn, text: 'À moi', page: '', chapter: '' }, now);
  await db.runAsync("UPDATE books SET cover = 'photos/x.jpg'");
  const before = await getBook(db, isbn);
  await importBooks(db, sample('goodreads.csv').books);
  expect(await getBook(db, isbn)).toEqual(before);
  expect(await listNotes(db, isbn)).toHaveLength(1);
});
test('même titre et même auteur : le même livre si l’un des deux n’a pas d’ISBN', async () => {
  await addBook(db, { title: 'NANA', author: 'Émile Zola', genre: null, isbn: '' }, now);
  await addBook(db, { title: 'Germinal', author: 'Émile Zola', genre: null, isbn }, now);
  const books = lines(`Nana,Émile Zola,9782070360024,read,,,
Germinal,Zola Emile,,read,,,
Germinal,Émile Zola,9782070368228,read,,,
Nana,Une autre,,read,,,`);
  expect((await newBooks(db, books)).map(({ title, author }) => [title, author])).toEqual([
    ['Germinal', 'Émile Zola'], ['Nana', 'Une autre']]);
});
test('renommé depuis, un livre sans ISBN est reconnu ; supprimé, il revient', async () => {
  const books = lines('Nana,Zola,,to-read,,,');
  await importBooks(db, books);
  const { id } = books[0]!;
  await updateBook(db, id, { title: 'Autre', author: '', genre: null });
  expect(await importBooks(db, books)).toBe(0);
  await deleteBook(db, id);
  expect(await importBooks(db, books)).toBe(1);
});
test('un échec n’ajoute rien, ni livre ni note', async () => {
  const [first, second] = lines(`Nana,Zola,,read,2024/01/01,,Oui\nCandide,Voltaire,,read,,,`);
  const broken = { ...second!, status: 'lu' } as unknown as ImportedBook;
  await expect(importBooks(db, [first!, broken])).rejects.toThrow();
  await expect(importBooks(db, [{ ...first!, notes: [null as unknown as string] }])).rejects.toThrow();
  expect(await count()).toBe(0);
  expect(await importBooks(db, [first!])).toBe(1); // la file continue
});
test('un livre abandonné arrive abandonné, ni en cours, ni à classer, ni terminé', async () => {
  await importBooks(db, lines('Nana,Zola,,did-not-finish,2024/01/01,2024/02/01,Trop long'));
  const nana = (await db.getAllAsync('SELECT * FROM books'))[0];
  expect(nana).toMatchObject({ title: 'Nana', status: 'abandoned', finishedAt: null });
  expect(await listUnranked(db, { kind: 'overall' })).toEqual([]);
  expect(await listCurrentBooks(db)).toEqual([]);
  expect((await listActivity(db)).map(({ kind }) => kind)).toEqual(['note', 'added']);
  expect([...(await computeUnlocked(db, now))]).toEqual(['firstPage', 'margin', 'noGrudge']);
});
test('la séance en cours continue', async () => {
  const { id } = await addBook(db, { title: 'T', author: '', genre: null, isbn: '' }, now);
  await startTimer(db, id, now);
  await importBooks(db, sample('babelio.csv').books);
  expect(await getTimer(db)).toMatchObject({ bookId: id });
});
test('sans date de fin : à classer, absent de l’activité « Terminé », et les succès comptent', async () => {
  await importBooks(db, lines('Nana,Zola,,read,2024/01/01,,\nCandide,Voltaire,,read,2024/01/02,2024/02/02,'));
  expect((await listUnranked(db, { kind: 'overall' })).map(({ title }) => title)).toEqual(['Candide', 'Nana']);
  expect((await listActivity(db)).filter(({ kind }) => kind === 'finished').map(({ title }) => title)).toEqual(['Candide']);
  expect([...(await computeUnlocked(db, now))]).toEqual(['firstPage', 'lastWord']);
  const nana = (await listUnranked(db, { kind: 'overall' }))[1]!;
  await setStatus(db, nana.id, 'reading', now);
  await setStatus(db, nana.id, 'finished', now); // terminé de nouveau : la date est connue
  expect((await getBook(db, nana.id))!.finishedAt).toBe(now.toISOString());
});

test('l’aperçu dit tout avant d’écrire', async () => {
  const file = sample('babelio.csv');
  expect(summarize(file, await newBooks(db, file.books))).toEqual({
    title: '5 livres trouvés',
    lines: [
      'À ajouter : 2 terminés, 1 en cours, 1 à lire, 1 abandonné.',
      '2 livres terminés n’ont pas de date de fin. Ils comptent dans le total, pas dans l’année.',
      '1 ligne illisible est laissée de côté.',
    ],
    action: 'Ajouter 5 livres',
  });
  const [line] = summarize(file, lines('A,Z,,dnf,,,\nB,Z,,abandoned,,,')).lines;
  expect(line).toBe('À ajouter : 0 terminé, 0 en cours, 0 à lire, 2 abandonnés.');
  expect(summarize(file, lines('A,Z,,read,,,')).lines[0]).toBe('À ajouter : 1 terminé, 0 en cours, 0 à lire.');
  await importBooks(db, file.books.slice(1));
  expect(summarize(file, await newBooks(db, file.books)).lines).toContain('4 livres sont déjà dans Libre. Ils ne changeront pas.');
  await importBooks(db, file.books);
  expect(summarize(file, await newBooks(db, file.books))).toMatchObject({
    lines: ['5 livres sont déjà dans Libre. Ils ne changeront pas.', '1 ligne illisible est laissée de côté.'], action: null });
  expect([0, 1, 2].map(doneMessage)).toEqual(['0 livre ajouté.', '1 livre ajouté.', '2 livres ajoutés.']);
});

test('2 000 livres, dont la moitié sans ISBN', async () => {
  const check = (first12: string) => {
    const sum = [...first12].reduce((total, digit, index) => total + Number(digit) * (index % 2 ? 3 : 1), 0);
    return first12 + ((10 - (sum % 10)) % 10);
  };
  const rows = Array.from({ length: 2000 }, (_, n) =>
    `Livre ${n},Autrice ${n % 300},${n % 2 ? check(`9782${String(n).padStart(8, '0')}`) : ''},read,2024/01/01,${n % 3 ? '2024/05/01' : ''},"<p>${'Très bien écrit. '.repeat(30)}</p>"`);
  const bytes = new Uint8Array(Buffer.from(HEADER + rows.join('\n')));
  const start = performance.now();
  const { books } = parse(bytes);
  expect(await importBooks(db, books)).toBe(2000);
  expect(await importBooks(db, parse(bytes).books)).toBe(0);
  expect(await count()).toBe(2000);
  expect(performance.now() - start).toBeLessThan(10_000);
});
