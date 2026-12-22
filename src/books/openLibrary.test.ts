import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { coverUrl, lookupIsbn } from './openLibrary';

const isbn = '9782070360024';
const reply = (body: unknown, ok = true) =>
  jest.spyOn(globalThis, 'fetch').mockResolvedValue({ ok, json: async () => body } as Response);
afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); });

test('livre trouvé, seul l’ISBN est envoyé', async () => {
  const fetch = reply({ [`ISBN:${isbn}`]: {
    title: 'L’étranger', authors: [{ name: 'Albert Camus' }, { name: 'B' }], subjects: [{ name: 'Fiction' }] } });
  expect(await lookupIsbn(isbn)).toEqual(
    { status: 'found', title: 'L’étranger', author: 'Albert Camus, B', genre: 'Roman', pages: null });
  expect(fetch.mock.calls[0]![0]).toBe(
    `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`);
});
test('champs absents ou mal formés', async () => {
  reply({ [`ISBN:${isbn}`]: { title: 'T', authors: 'x', subjects: [null, {}] } });
  expect(await lookupIsbn(isbn)).toEqual({ status: 'found', title: 'T', author: '', genre: null, pages: null });
});
test('réponse réelle : le nombre de pages est repris', async () => {
  reply(JSON.parse(readFileSync(join(__dirname, '../test/openLibrary/dune.json'), 'utf8')));
  expect(await lookupIsbn('9782266320481')).toMatchObject({ title: 'Dune - tome 1', pages: 928 });
});
test.each([0, -3, 1.5, 100_000, '928', null])('nombre de pages douteux, laissé vide : %j', async (pages) => {
  reply({ [`ISBN:${isbn}`]: { title: 'T', number_of_pages: pages } });
  expect(await lookupIsbn(isbn)).toMatchObject({ status: 'found', title: 'T', pages: null });
});
test.each([{}, { [`ISBN:${isbn}`]: {} }])('introuvable : %j', async (body) => {
  reply(body);
  expect(await lookupIsbn(isbn)).toEqual({ status: 'notFound' });
});
test.each([null, 'x', 3, [[]]])('JSON qui n’est pas un objet : %j', async (body) => {
  reply(body);
  expect(await lookupIsbn(isbn)).toEqual({ status: 'unavailable' });
});
test('erreur du serveur ou hors ligne', async () => {
  reply({}, false);
  expect(await lookupIsbn(isbn)).toEqual({ status: 'unavailable' });
  jest.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Network request failed'));
  expect(await lookupIsbn(isbn)).toEqual({ status: 'unavailable' });
});
test('abandonne après 10 secondes', async () => {
  jest.useFakeTimers();
  jest.spyOn(globalThis, 'fetch').mockImplementation((_url, init) => new Promise((_resolve, reject) =>
    init!.signal!.addEventListener('abort', () => reject(new Error('abort')))));
  const result = lookupIsbn(isbn);
  await jest.advanceTimersByTimeAsync(10_000);
  expect(await result).toEqual({ status: 'unavailable' });
});
test('l’URL de couverture se déduit de l’ISBN', () => {
  expect(coverUrl(isbn)).toBe(`https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`);
});
