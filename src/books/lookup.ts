import { request } from '../shared/request';
import { BNF_TIMEOUT_MS, type BnfLookup, lookupBnf } from './bnf';
import { coverUrl, type Lookup, lookupIsbn } from './openLibrary';

let lastRecord: { isbn: string; answer: Promise<BnfLookup> } | null = null;

/** The book, its cover, then the saved cover need the same record: it is asked for once. */
function bnfRecord(isbn: string): Promise<BnfLookup> {
  if (lastRecord?.isbn === isbn) return lastRecord.answer;
  const asked = { isbn, answer: lookupBnf(isbn) };
  lastRecord = asked;
  void asked.answer.then(({ status }) => {
    if (status === 'unavailable' && lastRecord === asked) lastRecord = null; // may be asked again
  });
  return asked.answer;
}

/**
 * Open Library, then the BnF. Never rejects. "notFound" when both answered without the book;
 * "unavailable" when one that did not answer may have it.
 */
export async function lookupBook(isbn: string, askBnf = bnfRecord): Promise<Lookup> {
  const first = await lookupIsbn(isbn);
  if (first.status === 'found') return first;
  const second = await askBnf(isbn);
  if (second.status === 'found') {
    const { title, author, genre, pages } = second;
    return { status: 'found', title, author, genre, pages };
  }
  return first.status === 'notFound' ? second : first;
}

/** Asks for the headers only: both sites answer with an error when they have no image. */
async function isImage(url: string, timeoutMs?: number): Promise<boolean> {
  const type = await request(url, (response) => response.headers.get('content-type'), {
    method: 'HEAD',
    timeoutMs,
  });
  return type?.startsWith('image/') ?? false;
}

/** The BnF's image address for the book, from the record already read. Never rejects. */
export async function bnfCover(isbn: string): Promise<string | undefined> {
  return (await bnfRecord(isbn)).coverUrl;
}

let lastFound: { isbn: string; url: string } | null = null;

/** The address `findCover` last found for this book: shown while it downloads, without asking again. */
export function knownCover(isbn: string): string | undefined {
  return lastFound?.isbn === isbn ? lastFound.url : undefined;
}

async function imageAddress(isbn: string, askBnf: typeof bnfRecord): Promise<string | null> {
  const first = coverUrl(isbn);
  if (await isImage(first)) return first;
  const second = (await askBnf(isbn)).coverUrl;
  return second !== undefined && (await isImage(second, BNF_TIMEOUT_MS)) ? second : null;
}

/** The address of the first source that has an image, or null. Never rejects. */
export async function findCover(isbn: string, askBnf = bnfRecord): Promise<string | null> {
  const url = await imageAddress(isbn, askBnf);
  if (url !== null) lastFound = { isbn, url };
  return url;
}

/** Three answers, each shown as it comes. None rejects. */
type Search = {
  book: Promise<Lookup>;
  cover: Promise<string | null>;
  /** From the BnF, for a book that Open Library knows without its number of pages. */
  pages: Promise<number | null>;
};

/** Asks the BnF once at most, even when it does not answer. */
export function searchBook(isbn: string): Search {
  let record: Promise<BnfLookup> | undefined;
  const askBnf = () => (record ??= bnfRecord(isbn));
  const book = lookupBook(isbn, askBnf);
  const pages = book.then(async (found) => {
    if (found.status !== 'found' || found.pages !== null) return null;
    const second = await askBnf();
    return second.status === 'found' ? second.pages : null;
  });
  return { book, cover: findCover(isbn, askBnf), pages };
}
