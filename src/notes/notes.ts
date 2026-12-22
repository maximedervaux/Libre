import type { Db } from '../shared/db';

export type Note = {
  id: number;
  bookId: string;
  text: string;
  page: number | null;
  chapter: string | null;
  createdAt: string;
  updatedAt: string;
};

/** As typed. */
export type NoteFields = { text: string; page: string; chapter: string };

/** Also the greatest number of pages of a book. */
export const MAX_PAGE = 99_999;

export function isBlank({ text, page, chapter }: NoteFields): boolean {
  return (text + page + chapter).trim() === '';
}

/** What to tell the reader before saving, or null when the note can be saved. */
export function noteProblem(fields: NoteFields): string | null {
  if (isBlank(fields)) return 'Écrivez quelques mots, une page ou un chapitre.';
  const page = fields.page.trim();
  const valid = page === '' || (/^\d+$/.test(page) && Number(page) >= 1 && Number(page) <= MAX_PAGE);
  return valid ? null : 'Cette page n’est pas valide.';
}

/** With an `id`, changes that note, which stays with its book. */
export async function saveNote(
  db: Db,
  note: NoteFields & { id?: number; bookId: string },
  now: Date,
): Promise<void> {
  const problem = noteProblem(note);
  if (problem !== null) throw new Error(problem);
  const text = note.text.trim();
  const page = note.page.trim() === '' ? null : Number(note.page);
  const chapter = note.chapter.trim() || null;
  const date = now.toISOString();
  if (note.id === undefined) {
    await db.runAsync(
      'INSERT INTO notes (bookId, text, page, chapter, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)',
      note.bookId, text, page, chapter, date, date,
    );
    return;
  }
  const { changes } = await db.runAsync(
    'UPDATE notes SET text = ?, page = ?, chapter = ?, updatedAt = ? WHERE id = ?',
    text, page, chapter, date, note.id,
  );
  if (changes === 0) throw new Error('Cette note n’existe plus.');
}

export function getNote(db: Db, id: number): Promise<Note | null> {
  return db.getFirstAsync<Note>('SELECT * FROM notes WHERE id = ?', id);
}

export function listNotes(db: Db, bookId: string): Promise<Note[]> {
  return db.getAllAsync<Note>('SELECT * FROM notes WHERE bookId = ? ORDER BY id DESC', bookId);
}

export async function deleteNote(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM notes WHERE id = ?', id);
}

/** Where the reader stopped: the last note added with a page or a chapter. */
export function getBookmark(db: Db, bookId: string): Promise<Note | null> {
  return db.getFirstAsync<Note>(
    `SELECT * FROM notes WHERE bookId = ? AND (page IS NOT NULL OR chapter IS NOT NULL)
     ORDER BY id DESC LIMIT 1`,
    bookId,
  );
}

/** Empty for a note without a place. */
export function formatPlace({ page, chapter }: Pick<Note, 'page' | 'chapter'>): string {
  if (chapter === null) return page === null ? '' : `Page ${page}`;
  const name = /^\d+$/.test(chapter) ? chapter : `« ${chapter} »`;
  return page === null ? `Chapitre ${name}` : `Chapitre ${name}, page ${page}`;
}
