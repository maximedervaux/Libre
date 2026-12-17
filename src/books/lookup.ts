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
export async function lookupBook(isbn: string): Promise<Lookup> {
  const first = await lookupIsbn(isbn);
  if (first.status === 'found') return first;
  const second = await bnfRecord(isbn);
  if (second.status === 'found') {
    const { title, author, genre } = second;
    return { status: 'found', title, author, genre };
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

let searches = 0;

/** How many covers needed the BnF so far: a long series of them must slow down. */
export function bnfSearches(): number {
  return searches;
}

/** The address of the first source that has an image, or null. Never rejects. */
export async function findCover(isbn: string): Promise<string | null> {
  const first = coverUrl(isbn);
  if (await isImage(first)) return first;
  searches++;
  const { coverUrl: second } = await bnfRecord(isbn);
  return second !== undefined && (await isImage(second, BNF_TIMEOUT_MS)) ? second : null;
}
