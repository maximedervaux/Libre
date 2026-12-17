import { request } from '../shared/request';
import { type BnfLookup, lookupBnf } from './bnf';
import { coverUrl, type Lookup, lookupIsbn } from './openLibrary';

let lastRecord: { isbn: string; answer: Promise<BnfLookup> } | null = null;

/** The book, its cover, then the saved cover need the same record: it is asked for once. */
function bnfRecord(isbn: string): Promise<BnfLookup> {
  if (lastRecord?.isbn === isbn) return lastRecord.answer;
  const asked = { isbn, answer: lookupBnf(isbn) };
  lastRecord = asked;
  void asked.answer.then(({ status }) => {
    if (status !== 'found' && lastRecord === asked) lastRecord = null; // may be asked again
  });
  return asked.answer;
}

/** Open Library, then the BnF. Never rejects; "unavailable" when neither of them answered. */
export async function lookupBook(isbn: string): Promise<Lookup> {
  const first = await lookupIsbn(isbn);
  if (first.status === 'found') return first;
  const second = await bnfRecord(isbn);
  if (second.status === 'found') {
    const { title, author, genre } = second;
    return { status: 'found', title, author, genre };
  }
  return second.status === 'notFound' ? second : first;
}

/** Asks for the headers only: both sites answer with an error when they have no image. */
async function isImage(url: string): Promise<boolean> {
  const type = await request(url, (response) => response.headers.get('content-type'), 'HEAD');
  return type?.startsWith('image/') ?? false;
}

/** The address of the first source that has an image, or null. Never rejects. */
export async function findCover(isbn: string): Promise<string | null> {
  const first = coverUrl(isbn);
  if (await isImage(first)) return first;
  const { coverUrl: second } = await bnfRecord(isbn);
  return second !== undefined && (await isImage(second)) ? second : null;
}
