import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { type ImportFile, readImportFile } from './readFile';

const now = new Date('2026-12-23T09:00:00Z');
const sample = (name: string) => new Uint8Array(readFileSync(join(__dirname, '../test/import', name)));
const read = (text: string) => readImportFile(new Uint8Array(Buffer.from(text)), now);
const file = (result: ReturnType<typeof readImportFile>) => {
  if ('problem' in result) throw new Error(result.problem);
  return result;
};
const brief = ({ books }: ImportFile) =>
  books.map(({ id, title, author, status, finishedAt }) => [id.slice(0, 13), title, author, status, finishedAt?.slice(0, 10) ?? null]);

test('Babelio : Windows-1252, points-virgules, « Nom Prénom »', () => {
  const babelio = file(readImportFile(sample('babelio.csv'), now));
  expect(babelio).toMatchObject({ source: 'babelio', unreadable: 1 });
  expect(brief(babelio).map(([, ...rest]) => rest)).toEqual([
    ['Madame Bovary; mœurs de province', 'Gustave Flaubert', 'finished', null],
    ['L\'éducation & le reste', 'Jean de La Fontaine', 'reading', null],
    ['Candide', 'Voltaire', 'finished', null],
    ['Thérèse "Raquin"', 'Émile Zola', 'toRead', null],
    ['Nana', 'Émile Zola', 'abandoned', null],
  ]);
  expect(babelio.books.map((book) => book.hasIsbn)).toEqual([true, true, false, false, false]);
  expect(babelio.books[0]!.addedAt).toBe('2026-09-05T11:42:22.000Z');
  expect(babelio.books[4]!.addedAt).toBe(now.toISOString()); // sans date d'ajout
});

test('Goodreads : ISBN protégés, critique, notes privées, pages, genre', () => {
  const goodreads = file(readImportFile(sample('goodreads.csv'), now));
  expect(goodreads).toMatchObject({ source: 'goodreads', unreadable: 0 });
  expect(goodreads.books[0]).toEqual({
    id: '9782070413119', key: 'madame bovary|flaubert gustave', hasIsbn: true,
    title: 'Madame Bovary', author: 'Gustave Flaubert', status: 'finished', pages: 528, genre: 'Roman',
    addedAt: '2024-08-01T10:00:00.000Z', finishedAt: '2024-08-23T10:00:00.000Z',
    notes: ['Lent, puis\nmagnifique.\n\n"Emma" & Charles.', 'Prêté à ma sœur'],
  });
  expect(goodreads.books.slice(1).map(({ title, status, pages, finishedAt }) => [title, status, pages, finishedAt])).toEqual([
    ['Candide, ou l\'Optimisme', 'finished', null, null], ['Germinal', 'toRead', null, null],
    ['Nana', 'abandoned', 480, null], ['Salammbô', 'reading', 300, null],
  ]);
  expect(goodreads.books[2]!.id).toBe('9780804429573'); // l'ISBN-10, faute d'ISBN-13
});

test('StoryGraph : dates partielles, en pause, abandonné, ASIN', () => {
  const storygraph = file(readImportFile(sample('storygraph.csv'), now));
  expect(storygraph).toMatchObject({ source: 'storygraph', unreadable: 0 });
  expect(brief(storygraph).map(([, title, , status, end]) => [title, status, end])).toEqual([
    ['Madame Bovary', 'finished', '2024-08-23'], ['Candide', 'finished', '2024-12-01'],
    ['Germinal', 'finished', '2021-01-01'], ['Nana', 'abandoned', null],
    ['Salammbô', 'reading', null], ['Thérèse Raquin', 'finished', null],
  ]);
  expect(storygraph.books[0]!.notes).toEqual(['Une prose parfaite.\nÀ relire.']);
  expect(storygraph.books[1]!.hasIsbn).toBe(false);
});

const HEADER = 'Title,Authors,ISBN/UID,Read Status,Date Added,Last Date Read,Review\n';
test('même livre deux fois dans le fichier : un seul, le plus avancé, la dernière date', () => {
  const { books } = file(read(`${HEADER}Nana,Zola,9782070413119,read,2024/02/01,2024/03/01,Un
Nana (poche),Zola,9782070413119,to-read,2024/01/01,,Deux
Nana,Zola,9782070413119,read,2024/02/02,2025/03/01,Un`));
  expect(books).toHaveLength(1);
  expect(books[0]).toMatchObject({ title: 'Nana', status: 'finished', notes: ['Un', 'Deux'] });
  expect(books[0]!.finishedAt).toMatch(/^2025-03-01/);
  expect(books[0]!.addedAt).toMatch(/^2024-01-01/);
});
test.each([
  ['to-read', 'abandoned', 'abandoned'], ['abandoned', 'currently-reading', 'reading'],
  ['did-not-finish', 'read', 'finished'], ['read', 'dnf', 'finished'],
])('deux lignes du même livre, %s puis %s : %s', (first, second, expected) => {
  const line = (status: string) => `Nana,Zola,9782070413119,${status},,,`;
  expect(file(read(`${HEADER}${line(first)}\n${line(second)}`)).books.map(({ status }) => status)).toEqual([expected]);
});
test('sans ISBN, il rejoint le même titre qui en a un ; deux ISBN restent deux éditions', () => {
  const { books } = file(read(`${HEADER}Candide,Voltaire,,to-read,,,
Nana,Zola,,read,2024/02/01,,
nana,ZOLA,9782070413119,to-read,2024/02/01,,
Nana,Zola,9782070360024,to-read,2024/02/01,,`));
  expect(books.map(({ id, status }) => [id.slice(0, 5), status])).toEqual([
    ['local', 'toRead'], ['97820', 'finished'], ['97820', 'toRead']]);
});
test('ligne trop courte ou sans titre', () => {
  expect(file(read(`${HEADER}Nana\n,Zola,9782070413119,read`))).toMatchObject({
    unreadable: 1, books: [{ title: 'Nana', author: '', status: 'toRead' }] });
});
test('une date de fin sans être terminé est laissée de côté', () => {
  expect(file(read(`${HEADER}Nana,Zola,,currently-reading,,2024/01/01,`)).books[0]!.finishedAt).toBeNull();
});

test.each([
  'abandoned', 'Abandonné', 'abandonnes', 'dnf', 'DNF', 'did-not-finish', 'Did Not Finish', "didn't finish", 'gave-up',
])('étagère Goodreads « %s » : abandonné', (shelf) => {
  const goodreads = `Title,Author,ISBN13,Exclusive Shelf,Date Read\nNana,Zola,,${shelf},2024/01/01`;
  expect(file(read(goodreads)).books[0]).toMatchObject({ status: 'abandoned', finishedAt: null });
});
test.each(['on-hold', 'abandoned-cities', 'wishlist'])('autre étagère « %s » : à lire', (shelf) => {
  expect(file(read(`Title,Author,ISBN13,Exclusive Shelf\nNana,Zola,,${shelf}`)).books[0]!.status).toBe('toRead');
});
test.each(['constructor', 'toString', '__proto__'])('état inconnu « %s » : à lire', (status) => {
  expect(file(read(`${HEADER}Nana,Zola,,${status},,,`)).books[0]!.status).toBe('toRead');
});

test.each([
  ['vide', '', 'n’est pas reconnu'], ['autre tableau', 'a,b\n1,2', 'n’est pas reconnu'],
  ['autre JSON', '{"books":[]}', 'n’est pas reconnu'], ['JSON abîmé', '{', 'n’est pas reconnu'],
  ['classeur ou zip', 'PK\u0003\u0004', 'compressé'], ['sauvegarde Libre', '{"app":"libre","version":2}', 'sauvegarde Libre'],
  ['fichier binaire', `${HEADER}Na\u0000na,Zola,,read,,,`, 'n’est pas reconnu'],
  ['en-tête seul', HEADER, 'aucun livre'],
])('refuse : %s', (_name, text, message) => {
  const result = read(text);
  expect('problem' in result && result.problem).toContain(message);
});
test('des octets au hasard ne font pas planter', () => {
  const bytes = Uint8Array.from({ length: 50_000 }, (_, index) => (index * 7919) % 256);
  expect(readImportFile(bytes, now)).toHaveProperty('problem');
});
