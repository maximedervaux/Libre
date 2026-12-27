import { isBookId, type Status } from '../books/books';
import { isValidDate, parseMinutes } from '../shared/dates';
import { isRecord } from '../shared/guards';
import { isPhotoData } from './backupPhotos';
import type { Backup } from './createBackup';
import { parseNotes } from './parseNotes';
import {
  check, parseList, parseOptionalPage, parseOptionalText, parseOptionalTime, parseText, parseTime,
} from './parseValues';

type BackupBook = Backup['books'][number];

const VERSION = 5;

/** The v1 and the v2 did not know « abandoned ». */
function parseStatus(value: unknown, version: number): Status {
  check(
    value === 'toRead' || value === 'reading' || value === 'finished' ||
    (value === 'abandoned' && version >= 3),
  );
  return value;
}

function parseRank(value: unknown): number | null {
  if (value === null) return null;
  check(typeof value === 'number' && Number.isSafeInteger(value) && value > 0);
  return value;
}

/** The v1 did not know them. */
function parsePages(value: unknown, version: number): number | null {
  return version === 1 ? null : parseOptionalPage(value);
}

/** The v4 added it: older files have no photo. */
function parsePhoto(value: unknown, version: number): string | null {
  if (version < 4 || value === null) return null;
  check(typeof value === 'string' && isPhotoData(value));
  return value;
}

function checkUnique(values: string[]): void {
  check(new Set(values).size === values.length);
}

function parseReading(value: unknown): BackupBook['readings'][number] {
  check(isRecord(value) && typeof value.date === 'string' && typeof value.minutes === 'number');
  const minutes = parseMinutes(String(value.minutes));
  check(isValidDate(value.date) && minutes !== null);
  return { date: value.date, minutes, createdAt: parseTime(value.createdAt) };
}

/** The v5 added the page of the book: older files have it in their notes. */
function parseNotesAndPage(value: Record<string, unknown>, version: number) {
  const parsed = parseNotes(value.notes, version);
  if (version < 5) return parsed;
  const currentPage = parseOptionalPage(value.currentPage);
  const pageAt = parseOptionalTime(value.pageAt);
  check((currentPage === null) === (pageAt === null));
  return { notes: parsed.notes, currentPage, pageAt };
}

function parseBook(value: unknown, version: number): BackupBook {
  check(isRecord(value));
  const book: BackupBook = {
    id: parseText(value.id),
    title: parseText(value.title),
    author: parseText(value.author),
    genre: parseOptionalText(value.genre),
    status: parseStatus(value.status, version),
    addedAt: parseTime(value.addedAt),
    finishedAt: parseOptionalTime(value.finishedAt),
    overallRank: parseRank(value.overallRank),
    genreRank: parseRank(value.genreRank),
    rankedAt: parseOptionalTime(value.rankedAt),
    pages: parsePages(value.pages, version),
    photo: parsePhoto(value.photo, version),
    readings: parseList(value.readings, parseReading),
    ...parseNotesAndPage(value, version),
  };
  check(isBookId(book.id) && book.title !== '');
  const finished = book.status === 'finished';
  // Since the v3, the end of a finished book may be unknown.
  check(finished ? version >= 3 || book.finishedAt !== null : book.finishedAt === null);
  check(finished || (book.overallRank ?? book.genreRank ?? book.rankedAt) === null);
  check(book.genreRank === null || book.genre !== null);
  return book;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Rebuilds every object from its known fields, in the current format. Throws a message for the reader. */
export function parseBackup(text: string): Backup {
  const file = parseJson(text);
  check(isRecord(file) && file.app === 'libre' && typeof file.version === 'number');
  const { version } = file;
  if (version > VERSION) {
    throw new Error('Cette sauvegarde vient d’une version plus récente de Libre.');
  }
  check(version === 1 || version === 2 || version === 3 || version === 4 || version === VERSION);
  const exportedAt = parseTime(file.exportedAt);
  const books = parseList(file.books, (book) => parseBook(book, version));
  checkUnique(books.map((book) => book.id));
  checkUnique(books.flatMap(({ overallRank }) => (overallRank === null ? [] : String(overallRank))));
  checkUnique(
    books.flatMap(({ genre, genreRank }) => (genreRank === null ? [] : `${genreRank} ${genre}`)),
  );
  return { app: 'libre', version: VERSION, exportedAt, books };
}
