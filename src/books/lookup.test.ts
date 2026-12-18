import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type * as Lookup from './lookup';

const isbn = '9782017080114';
const bnfRecord = readFileSync(join(__dirname, '../test/bnf/redRising.xml'), 'utf8');
const bnfEmpty = readFileSync(join(__dirname, '../test/bnf/empty.xml'), 'utf8');
const olCover = `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`;
const bnfCover = 'https://catalogue.bnf.fr/couverture?&appName=NE&idArk=ark:/12148/cb45651350v&couverture=1';

type Answer = { body?: string; status?: number; type?: string };
const OFFLINE: Answer = { status: 0 };
const IMAGE: Answer = { type: 'image/jpeg' };
const MISSING: Answer = { status: 404 };
const olBook: Answer = {
  body: JSON.stringify({ [`ISBN:${isbn}`]: { title: 'Dune - tome 1', authors: [{ name: 'Frank Herbert' }] } }),
};

let calls: string[];
let lookupBook: typeof Lookup.lookupBook;
let findCover: typeof Lookup.findCover;
let bnfAddress: typeof Lookup.bnfCover;
let knownCover: typeof Lookup.knownCover;

type Source = 'olBook' | 'olCover' | 'bnfBook' | 'bnfCover';
function sourceOf(url: string): Source {
  if (url === olCover) return 'olCover';
  if (url === bnfCover) return 'bnfCover';
  return url.startsWith('https://openlibrary.org/') ? 'olBook' : 'bnfBook';
}

function web(answers: Partial<Record<Source, Answer>>) {
  jest.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const source = sourceOf(input as string);
    calls.push(`${init?.method ?? 'GET'} ${source}`);
    const { body = '', status = 200, type = 'text/html' } = answers[source] ?? MISSING;
    if (status === 0) throw new TypeError('Network request failed');
    return {
      ok: status === 200,
      headers: { get: () => type },
      text: async () => body,
      json: async () => JSON.parse(body) as unknown,
    } as unknown as Response;
  });
}

beforeEach(() => {
  calls = [];
  jest.resetModules(); // nothing remembered from the previous test
  ({ lookupBook, findCover, bnfCover: bnfAddress, knownCover } = jest.requireActual<typeof Lookup>('./lookup'));
});
afterEach(() => jest.restoreAllMocks());

const redRising = { status: 'found', title: 'Red rising', author: 'Pierce Brown' };

describe('lookupBook', () => {
  test('trouvé sur Open Library : la BnF n’est pas interrogée', async () => {
    web({ olBook });
    expect(await lookupBook(isbn)).toMatchObject({ status: 'found', title: 'Dune - tome 1' });
    expect(calls).toEqual(['GET olBook']);
  });

  test.each([['introuvable', { body: '{}' }], ['en panne', { status: 503 }], ['hors ligne', OFFLINE]])(
    'Open Library %s : la BnF répond',
    async (_name, answer) => {
      web({ olBook: answer, bnfBook: { body: bnfRecord } });
      expect(await lookupBook(isbn)).toMatchObject(redRising);
    },
  );

  test.each([
    ['notFound', { body: '{}' }, { body: bnfEmpty }],
    ['unavailable', { body: '{}' }, OFFLINE],
    ['unavailable', OFFLINE, { body: bnfEmpty }],
    ['unavailable', OFFLINE, { status: 500 }],
  ])('%s', async (status, ol, bnf) => {
    web({ olBook: ol, bnfBook: bnf });
    expect(await lookupBook(isbn)).toEqual({ status });
  });
});

describe('findCover', () => {
  test('Open Library a l’image : rien d’autre n’est demandé, et l’image n’est pas téléchargée', async () => {
    web({ olCover: IMAGE });
    expect(await findCover(isbn)).toBe(olCover);
    expect(calls).toEqual(['HEAD olCover']);
  });

  test.each([['absente', MISSING], ['hors ligne', OFFLINE], ['qui n’est pas une image', {}]])(
    'image d’Open Library %s : celle de la BnF',
    async (_name, answer) => {
      web({ olCover: answer, bnfBook: { body: bnfRecord }, bnfCover: IMAGE });
      expect(await findCover(isbn)).toBe(bnfCover);
      expect(calls).toEqual(['HEAD olCover', 'GET bnfBook', 'HEAD bnfCover']);
    },
  );

  test.each([
    ['sans image', { bnfBook: { body: bnfRecord }, bnfCover: { status: 500 } }],
    ['sans notice', { bnfBook: { body: bnfEmpty } }],
    ['hors ligne', { olCover: OFFLINE, bnfBook: OFFLINE }],
  ])('aucune couverture : %s', async (_name, answers) => {
    web(answers);
    expect(await findCover(isbn)).toBeNull();
    expect(knownCover(isbn)).toBeUndefined();
  });
});

test('le livre puis sa couverture : une seule notice demandée à la BnF', async () => {
  web({ olBook: { body: '{}' }, bnfBook: { body: bnfRecord }, bnfCover: IMAGE });
  const [book, cover] = await Promise.all([lookupBook(isbn), findCover(isbn)]);
  expect(book).toMatchObject(redRising);
  expect(book).not.toHaveProperty('coverUrl');
  expect(cover).toBe(bnfCover);
  expect(await findCover(isbn)).toBe(bnfCover); // when the book is saved
  expect(calls.filter((call) => call === 'GET bnfBook')).toHaveLength(1);
});

test('l’adresse trouvée est retenue pour ce livre seulement', async () => {
  web({ olCover: MISSING, bnfBook: { body: bnfRecord }, bnfCover: IMAGE });
  expect(knownCover(isbn)).toBeUndefined();
  await findCover(isbn);
  expect(knownCover(isbn)).toBe(bnfCover);
  expect(knownCover('9782070360024')).toBeUndefined();
});

test('l’adresse de la BnF pour un téléchargement : la notice déjà lue, sans vérifier l’image', async () => {
  web({ olBook: { body: '{}' }, bnfBook: { body: bnfRecord } });
  await lookupBook(isbn);
  expect(await bnfAddress(isbn)).toBe(bnfCover);
  expect(calls).toEqual(['GET olBook', 'GET bnfBook']);
});

test('un livre inconnu de la BnF ne lui est demandé qu’une fois', async () => {
  web({ olBook: { body: '{}' }, bnfBook: { body: bnfEmpty } });
  expect(await lookupBook(isbn)).toEqual({ status: 'notFound' });
  expect(await findCover(isbn)).toBeNull();
  expect(await findCover(isbn)).toBeNull(); // when the book is saved
  expect(calls.filter((call) => call === 'GET bnfBook')).toHaveLength(1);
});

test('un échec de la BnF n’est pas retenu', async () => {
  web({ bnfBook: OFFLINE });
  expect(await findCover(isbn)).toBeNull();
  web({ bnfBook: { body: bnfRecord }, bnfCover: IMAGE });
  expect(await findCover(isbn)).toBe(bnfCover);
});
