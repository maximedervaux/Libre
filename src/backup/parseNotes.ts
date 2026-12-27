import { isRecord } from '../shared/guards';
import type { BackupNote } from './createBackup';
import { check, parseList, parseOptionalPage, parseOptionalText, parseText, parseTime } from './parseValues';

function parseNote(value: unknown, version: number): BackupNote {
  check(isRecord(value));
  const text = parseText(value.text);
  const page = parseOptionalPage(value.page);
  const chapter = parseOptionalText(value.chapter);
  // Until the v4, a note could hold only a page or a chapter.
  check(text !== '' || (version < 5 && (page !== null || chapter !== null)));
  return { text, page, chapter, createdAt: parseTime(value.createdAt), updatedAt: parseTime(value.updatedAt) };
}

/**
 * Until the v4, the page of the book was that of the last note with one: taken over, then the
 * notes without a text go, as in `migrations.ts`. Since the v5 the book has its own page, and
 * the notes say nothing about it: null here.
 */
export function parseNotes(
  value: unknown,
  version: number,
): { notes: BackupNote[]; currentPage: number | null; pageAt: string | null } {
  const notes = parseList(value, (note) => parseNote(note, version));
  if (version >= 5) return { notes, currentPage: null, pageAt: null };
  const last = notes.filter(({ page }) => page !== null).at(-1);
  return {
    notes: notes.filter(({ text }) => text !== ''),
    currentPage: last?.page ?? null,
    pageAt: last?.createdAt ?? null,
  };
}
