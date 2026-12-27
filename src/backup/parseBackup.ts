import { isBookId, type Status } from '../books/books';
import { isPageCount } from '../books/bookValues';
import { noteProblem } from '../notes/notes';
import { isValidDate, parseMinutes } from '../shared/dates';
import { isRecord } from '../shared/guards';
import { isPhotoData } from './backupPhotos';
import type { Backup } from './createBackup';

type BackupBook = Backup['books'][number];

const VERSION = 4;

function check(valid: boolean): asserts valid {
  if (!valid) throw new Error('Ce fichier n’est pas une sauvegarde Libre valide.');
}

/** Trimmed, like what the forms save. */
function parseText(value: unknown): string {
  check(typeof value === 'string');
  return value.trim();
}

function parseOptionalText(value: unknown): string | null {
  return value === null ? null : parseText(value) || null;
}

/** Exactly what `toISOString` writes: dates are sorted as text. */
function parseTime(value: unknown): string {
  check(typeof value === 'string');
  const time = Date.parse(value);
  check(!Number.isNaN(time) && new Date(time).toISOString() === value);
  return value;
}

function parseOptionalTime(value: unknown): string | null {
  return value === null ? null : parseTime(value);
}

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
  if (version === 1 || value === null) return null;
  check(isPageCount(value));
  return value;
}

/** The v4 added it: older files have no photo. */
function parsePhoto(value: unknown, version: number): string | null {
  if (version < 4 || value === null) return null;
  check(typeof value === 'string' && isPhotoData(value));
  return value;
}

function parseList<T>(value: unknown, parse: (item: unknown) => T): T[] {
  check(Array.isArray(value));
  return value.map((item: unknown) => parse(item));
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

function parseNote(value: unknown): BackupBook['notes'][number] {
  check(isRecord(value) && (value.page === null || typeof value.page === 'number'));
  const text = parseText(value.text);
  const chapter = parseOptionalText(value.chapter);
  check(noteProblem({ text, page: String(value.page ?? ''), chapter: chapter ?? '' }) === null);
  return {
    text,
    page: value.page,
    chapter,
    createdAt: parseTime(value.createdAt),
    updatedAt: parseTime(value.updatedAt),
  };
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
    notes: parseList(value.notes, parseNote),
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
  check(version === 1 || version === 2 || version === 3 || version === VERSION);
  const exportedAt = parseTime(file.exportedAt);
  const books = parseList(file.books, (book) => parseBook(book, version));
  checkUnique(books.map((book) => book.id));
  checkUnique(books.flatMap(({ overallRank }) => (overallRank === null ? [] : String(overallRank))));
  checkUnique(
    books.flatMap(({ genre, genreRank }) => (genreRank === null ? [] : `${genreRank} ${genre}`)),
  );
  return { app: 'libre', version: VERSION, exportedAt, books };
}
