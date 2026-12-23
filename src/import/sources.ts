import type { Status } from '../books/books';
import { DEFAULT_GENRES } from '../genres/guessGenre';
import {
  givenNameFirst, parseDate, parseIsbn, parseLine, parsePageCount, parseReview, words,
} from './values';

export type SourceId = 'babelio' | 'goodreads' | 'storygraph';

/** One line of the file. */
export type Entry = {
  isbn: string | null;
  title: string;
  author: string;
  status: Status;
  addedAt: string | null;
  finishedAt: string | null;
  pages: number | null;
  genre: string | null;
  notes: string[];
};

/** The field of a column named in the words of `words`; empty when the line is too short. */
type Field = (column: string) => string;

type Source = {
  id: SourceId;
  /** All of them in the header: this file comes from there. */
  columns: string[];
  read: (field: Field, now: Date) => Entry;
};

/**
 * Goodreads has no shelf for a book given up: readers make their own, under one of these names.
 * Anything else is « à lire ».
 */
const STATUSES = new Map<string, Status>([
  ['lu', 'finished'], ['read', 'finished'],
  ['en cours', 'reading'], ['currently reading', 'reading'], ['paused', 'reading'],
  ...[
    'abandonne', 'abandonnes', 'abandonnee', 'abandonnees', 'abandoned', 'abandon', 'dnf', 'did not finish',
    'didnt finish', 'didn t finish', 'given up', 'gave up', 'gave up on',
  ].map((name): [string, Status] => [name, 'abandoned']),
]);
const parseStatus = (field: string): Status => STATUSES.get(words(field)) ?? 'toRead';

/** Only when a single shelf bears the very name of a genre. */
function genreOf(shelves: string): string | null {
  const names = new Set(shelves.split(',').map(words));
  const genres = DEFAULT_GENRES.filter((genre) => names.has(words(genre)));
  return genres.length === 1 ? (genres[0] ?? null) : null;
}

const notesOf = (...fields: string[]) => fields.map(parseReview).filter((text) => text !== '');

export const SOURCES: readonly Source[] = [
  {
    id: 'babelio',
    columns: ['isbn', 'titre', 'auteur', 'statut'],
    read: (field, now) => ({
      isbn: parseIsbn(field('isbn')),
      title: parseLine(field('titre')),
      author: givenNameFirst(parseLine(field('auteur'))),
      status: parseStatus(field('statut')),
      addedAt: parseDate(field('date d entree dans babelio'), now),
      finishedAt: null, // the file has no reading date
      pages: null,
      genre: null,
      notes: [],
    }),
  },
  {
    id: 'goodreads',
    columns: ['title', 'author', 'isbn13', 'exclusive shelf'],
    read: (field, now) => ({
      isbn: parseIsbn(field('isbn13')) ?? parseIsbn(field('isbn')),
      title: parseLine(field('title')),
      author: parseLine(field('author')),
      status: parseStatus(field('exclusive shelf')),
      addedAt: parseDate(field('date added'), now),
      finishedAt: parseDate(field('date read'), now),
      pages: parsePageCount(field('number of pages')),
      genre: genreOf(field('bookshelves')),
      notes: notesOf(field('my review'), field('private notes')),
    }),
  },
  {
    id: 'storygraph',
    columns: ['title', 'authors', 'isbn uid', 'read status'],
    read: (field, now) => ({
      isbn: parseIsbn(field('isbn uid')),
      title: parseLine(field('title')),
      author: parseLine(field('authors')),
      status: parseStatus(field('read status')),
      addedAt: parseDate(field('date added'), now),
      finishedAt: parseDate(field('last date read'), now),
      pages: null,
      genre: null,
      notes: notesOf(field('review')),
    }),
  },
];
