import { parseBackup } from './parseBackup';

const iso = '2026-12-17T10:00:00.000Z';
const book = {
  id: '9782070360024', title: 'T', author: '', genre: 'Roman', status: 'finished', addedAt: iso,
  finishedAt: iso, overallRank: null, genreRank: null, rankedAt: null, pages: 380, photo: null, currentPage: null, pageAt: null, readings: [], notes: [],
};
const other = { ...book, id: 'local-mja1b2c3-x4y5z6' };
const reading = { date: '2026-02-01', minutes: 10, createdAt: iso };
const note = { text: 'n', page: null, chapter: null, createdAt: iso, updatedAt: iso };
const file = (...books: unknown[]) => JSON.stringify({ app: 'libre', version: 5, exportedAt: iso, books });
const without = (key: string) => Object.fromEntries(Object.entries(book).filter(([k]) => k !== key));

test.each([
  ['rangs avec des trous', file({ ...book, overallRank: 7, genreRank: 3 }, { ...other, overallRank: 2 })],
  ['même rang dans deux genres', file({ ...book, genreRank: 1 }, { ...other, genre: 'Essai', genreRank: 1 })],
  ['livre retiré des classements', file({ ...book, rankedAt: iso })],
  ['identifiant local court', file({ ...book, id: 'local-mja1b2c3-i' })],
  ['page en cours', file({ ...book, currentPage: 142, pageAt: iso }, { ...other, currentPage: 99_999, pageAt: iso })],
  ['note avec une page, sans page en cours', file({ ...book, notes: [{ ...note, page: 50, chapter: 'II' }] })],
  ['terminé sans date de fin', file({ ...book, finishedAt: null })],
  ['livre abandonné', file({ ...book, status: 'abandoned', finishedAt: null, readings: [reading], notes: [note] })],
  ['nombre de pages inconnu', file({ ...book, pages: null })],
  ['plus grand nombre de pages', file({ ...book, pages: 99_999 })],
  ['journée entière', file({ ...book, readings: [{ ...reading, minutes: 1440 }] })],
])('accepte : %s', (_name, text) => {
  expect(parseBackup(text)).toEqual(JSON.parse(text));
});

test.each([
  ['fichier vide', ''], ['tableau', '[]'],
  ['version absente', '{"app":"libre","books":[]}'],
  ['version inconnue', '{"app":"libre","version":0,"books":[]}'],
  ['sans liste de livres', JSON.stringify({ app: 'libre', version: 1, exportedAt: iso, books: {} })],
  ['date d’export fausse', JSON.stringify({ app: 'libre', version: 1, exportedAt: '', books: [] })],
  ['livre qui n’est pas un objet', file(null)],
  ...Object.keys(book).map((key): [string, string] => [`champ ${key} absent`, file(without(key))]),
  ['ISBN à tirets', file({ ...book, id: '978-2-07-036002-4' })],
  ['identifiant local inconnu', file({ ...book, id: 'local-../x' })],
  ['auteur qui n’est pas un texte', file({ ...book, author: 3 })],
  ['date sans heure', file({ ...book, addedAt: '2026-12-17' })],
  ['date décalée', file({ ...book, addedAt: '2026-02-30T10:00:00.000Z' })],
  ['date de fin sans être terminé', file({ ...book, status: 'reading' })],
  ['abandonné avec une date de fin', file({ ...book, status: 'abandoned' })],
  ['abandonné et classé', file({ ...book, status: 'abandoned', finishedAt: null, overallRank: 1 })],
  ['rang général en double', file({ ...book, overallRank: 1 }, { ...other, overallRank: 1 })],
  ['rang de genre en double', file({ ...book, genreRank: 1 }, { ...other, genreRank: 1 })],
  ['rang de genre sans genre', file({ ...book, genre: null, genreRank: 1 })],
  ['rang nul', file({ ...book, overallRank: 0 })],
  ['rang décimal', file({ ...book, genreRank: 1.5 })],
  ['rang en texte', file({ ...book, overallRank: '1' })],
  ...[0, -1, 1.5, 100_000, '380', ''].map((pages): [string, string] =>
    [`nombre de pages ${JSON.stringify(pages)}`, file({ ...book, pages })]),
  ['minutes décimales', file({ ...book, readings: [{ ...reading, minutes: 1.5 }] })],
  ['minutes en texte', file({ ...book, readings: [{ ...reading, minutes: '10' }] })],
  ['plus d’une journée', file({ ...book, readings: [{ ...reading, minutes: 1441 }] })],
  ['date de lecture fausse', file({ ...book, readings: [{ ...reading, createdAt: 'hier' }] })],
  ...[0, -1, 1.5, 100_000, '142', ''].map((currentPage): [string, string] =>
    [`page en cours ${JSON.stringify(currentPage)}`, file({ ...book, currentPage, pageAt: iso })]),
  ['page en cours sans son instant', file({ ...book, currentPage: 142 })],
  ['instant sans page en cours', file({ ...book, pageAt: iso })],
  ['instant de la page faux', file({ ...book, currentPage: 142, pageAt: 'hier' })],
  ['note sans texte', file({ ...book, notes: [{ ...note, text: ' ', page: 1, chapter: 'II' }] })],
  ['page trop grande', file({ ...book, notes: [{ ...note, page: 100_000 }] })],
  ['page en texte', file({ ...book, notes: [{ ...note, page: '12' }] })],
  ['date de note fausse', file({ ...book, notes: [{ ...note, updatedAt: null }] })],
])('refuse : %s', (_name, text) => {
  expect(() => parseBackup(text)).toThrow('Ce fichier n’est pas une sauvegarde Libre valide.');
});

const v1 = (...books: unknown[]) => JSON.stringify({ app: 'libre', version: 1, exportedAt: iso, books });
test('une sauvegarde de la v1 s’importe, sans nombre de pages', () => {
  const old = without('pages');
  const { version, books } = parseBackup(v1({ ...old, readings: [reading], notes: [note] }));
  expect(version).toBe(5);
  expect(books).toEqual([{ ...book, pages: null, readings: [reading], notes: [note] }]);
});
test('une sauvegarde de la v1 reste validée', () => {
  expect(() => parseBackup(v1({ ...without('pages'), title: '' }))).toThrow('pas une sauvegarde Libre valide.');
});
const v2 = (...books: unknown[]) => JSON.stringify({ app: 'libre', version: 2, exportedAt: iso, books });
test('une sauvegarde de la v2 s’importe, avec son nombre de pages', () => {
  const { version, books } = parseBackup(v2(book, { ...other, status: 'reading', finishedAt: null }));
  expect(version).toBe(5);
  expect(books).toEqual([book, { ...other, status: 'reading', finishedAt: null }]);
});
test.each([
  ['v1', v1({ ...without('pages'), finishedAt: null })], ['v2', v2({ ...book, finishedAt: null })],
])('%s : un livre terminé sans date de fin reste refusé', (_name, text) => {
  expect(() => parseBackup(text)).toThrow('pas une sauvegarde Libre valide.');
});
test.each([
  ['v1', v1({ ...without('pages'), status: 'abandoned', finishedAt: null })],
  ['v2', v2({ ...book, status: 'abandoned', finishedAt: null })],
])('%s : l’état abandonné n’existait pas, il reste refusé', (_name, text) => {
  expect(() => parseBackup(text)).toThrow('pas une sauvegarde Libre valide.');
});
test.each([6, 40])('refuse la version %i, plus récente', (version) => {
  expect(() => parseBackup(JSON.stringify({ app: 'libre', version, exportedAt: iso, books: [] }))).toThrow(
    'Cette sauvegarde vient d’une version plus récente de Libre.');
});

const v3 = (...books: unknown[]) => JSON.stringify({ app: 'libre', version: 3, exportedAt: iso, books });
test('une sauvegarde de la v3 s’importe, sans photo, au format 5', () => {
  const { version, books } = parseBackup(v3({ ...without('photo'), photo: '/9j/AAAA' }));
  expect(version).toBe(5);
  expect(books).toEqual([book]);
});
test('une photo est gardée, ou null', () => {
  const photo = `/9j/${'A'.repeat(100)}==`.slice(0, 104);
  expect(parseBackup(file({ ...book, photo })).books[0]?.photo).toBe(photo);
  expect(parseBackup(file(book)).books[0]?.photo).toBeNull();
});
test.each([1, 2, 3, 4])('version %i : la page vient des notes, jamais des champs qu’elle ne connaît pas', (version) => {
  const notes = [{ ...note, page: 10 }, { ...note, text: '', page: 142, createdAt: '2026-12-18T10:00:00.000Z' }];
  const old = { ...book, currentPage: 7, pageAt: 'hier' };
  const text = JSON.stringify({ app: 'libre', version, exportedAt: iso, books: [{ ...old, notes }, { ...old, id: other.id }] });
  const { version: format, books } = parseBackup(text);
  expect(format).toBe(5);
  expect(books[0]).toMatchObject({ currentPage: 142, pageAt: '2026-12-18T10:00:00.000Z', notes: [{ ...note, page: 10 }] });
  expect(books[1]).toMatchObject({ currentPage: null, pageAt: null, notes: [] });
});
test('une photo de la v4 est gardée', () => {
  const text = JSON.stringify({ app: 'libre', version: 4, exportedAt: iso, books: [{ ...book, photo: '/9j/AAAA' }] });
  expect(parseBackup(text).books[0]?.photo).toBe('/9j/AAAA');
});
const bigPhoto = `/9j/${'A'.repeat(4_000_000)}`;
test.each([
  ['svg', '<svg>'], ['vide', ''], ['nombre', 42], ['PNG', 'iVBORw0KGgoAAAA='], ['préfixe data:', 'data:image/jpeg;base64,/9j/AAAA'],
  ['longueur fausse', '/9j/AAA'], ['gros et abîmé', `${bigPhoto}!`],
])('refuse une photo : %s', (_name, photo) => {
  expect(() => parseBackup(file(book, { ...other, photo }))).toThrow('Ce fichier n’est pas une sauvegarde Libre valide.');
});
test('accepte une photo de plusieurs Mo', () => {
  expect(parseBackup(file({ ...book, photo: bigPhoto })).books[0]?.photo).toBe(bigPhoto);
});

test('ignore les champs inconnus', () => {
  const text = file({ ...book, cover: '../x', readings: [{ ...reading, id: 9 }] })
    .replace('{"id"', '{"__proto__":{"a":1},"id"');
  expect(parseBackup(text).books).toEqual([{ ...book, readings: [reading] }]);
});
test('enlève les espaces autour, comme les formulaires', () => {
  const text = file({ ...book, title: ' T ', genre: ' ', notes: [{ ...note, chapter: ' ' }] });
  expect(parseBackup(text).books).toEqual([{ ...book, genre: null, notes: [note] }]);
});
