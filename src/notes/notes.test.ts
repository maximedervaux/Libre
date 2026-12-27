import { addBook, deleteBook } from '../books/books';
import type { Db } from '../shared/db';
import { openTestDb } from '../test/openTestDb';
import {
  deleteNote, formatPlace, getNote, listNotes, noteProblem, saveNote,
} from './notes';

const now = new Date('2026-12-17T10:00:00Z');
const later = new Date('2026-12-18T10:00:00Z');

let db: Db;
let bookId: string;
let otherId: string;
beforeEach(async () => {
  db = await openTestDb();
  const add = (title: string) => addBook(db, { title, author: '', genre: null, isbn: '' }, now);
  bookId = (await add('A')).id;
  otherId = (await add('B')).id;
});

const note = (text: string, page = '', chapter = '') => ({ bookId, text, page, chapter });

test('ajouter, modifier, supprimer', async () => {
  await saveNote(db, note(' Première '), now);
  await saveNote(db, note('Ligne 1\nLigne 2 📖', ' 142 ', ' La plage '), now);
  const [second, first] = await listNotes(db, bookId);
  expect(second).toMatchObject({ text: 'Ligne 1\nLigne 2 📖', page: 142, chapter: 'La plage' });
  expect(first).toMatchObject({ text: 'Première', page: null, chapter: null });
  await saveNote(db, { ...note('Corrigée'), id: first!.id }, later);
  expect(await getNote(db, first!.id)).toMatchObject(
    { text: 'Corrigée', createdAt: now.toISOString(), updatedAt: later.toISOString() });
  await deleteNote(db, first!.id);
  expect(await listNotes(db, bookId)).toHaveLength(1);
});
test.each([['', '12', ''], [' \n ', '', ''], ['', '', '3'], ['', '12', 'La plage']])(
  'le texte est obligatoire : « %s », page « %s », chapitre « %s »',
  async (text, page, chapter) => {
    await expect(saveNote(db, note(text, page, chapter), now)).rejects.toThrow('Écrivez quelques mots.');
    expect(await listNotes(db, bookId)).toEqual([]);
  });
test('modifier une note pour vider son texte est refusé, elle reste telle quelle', async () => {
  await saveNote(db, note('x', '12', '3'), now);
  const [saved] = await listNotes(db, bookId);
  await expect(saveNote(db, { ...note(' ', '12', '3'), id: saved!.id }, later))
    .rejects.toThrow('Écrivez quelques mots.');
  expect(await getNote(db, saved!.id)).toEqual(saved);
});
test.each(['0', '-3', '12,5', 'abc'])('refuse la page « %s »', (page) =>
  expect(saveNote(db, note('x', page), now)).rejects.toThrow('Cette page n’est pas valide.'));
test('lieu affiché', () => {
  expect(formatPlace({ page: 142, chapter: null })).toBe('Page 142');
  expect(formatPlace({ page: 142, chapter: '12' })).toBe('Chapitre 12, page 142');
  expect(formatPlace({ page: null, chapter: 'La plage' })).toBe('Chapitre « La plage »');
});
test('lieu affiché : titre et page, ou rien', () => {
  expect(formatPlace({ page: 142, chapter: 'La plage' })).toBe('Chapitre « La plage », page 142');
  expect(formatPlace({ page: null, chapter: null })).toBe('');
});
test.each(['1', '99999'])('accepte la page « %s »', async (page) => {
  await saveNote(db, note('x', page), now);
  expect(await listNotes(db, bookId)).toMatchObject([{ text: 'x', page: Number(page) }]);
});
test.each(['100000', '9007199254740993', '1e3', '0x10', '1 2'])('refuse aussi la page « %s »', (page) =>
  expect(saveNote(db, note('x', page), now)).rejects.toThrow('Cette page n’est pas valide.'));
test('une modification refusée ne change rien', async () => {
  await saveNote(db, note('x', '12'), now);
  const [saved] = await listNotes(db, bookId);
  await expect(saveNote(db, { ...note('', '12'), id: saved!.id }, later)).rejects.toThrow('Écrivez');
  expect(await getNote(db, saved!.id)).toEqual(saved);
});
test('modifier une note supprimée échoue, sans en créer une autre', async () => {
  await expect(saveNote(db, { ...note('x'), id: 99 }, now)).rejects.toThrow('Cette note n’existe plus.');
  expect(await listNotes(db, bookId)).toEqual([]);
  expect(await getNote(db, 99)).toBeNull();
});
test('modifier garde le livre d’origine et l’ordre des notes', async () => {
  await saveNote(db, note('a', '80'), now);
  await saveNote(db, note('b', '90'), now);
  const [, first] = await listNotes(db, bookId);
  await saveNote(db, { ...note('relu', '81'), id: first!.id, bookId: otherId }, later);
  expect(await getNote(db, first!.id)).toMatchObject({ bookId, page: 81 });
  expect((await listNotes(db, bookId)).map(({ page }) => page)).toEqual([90, 81]);
});
test('chaque livre a ses notes, supprimées avec lui', async () => {
  await saveNote(db, note('a', '80'), now);
  expect(await listNotes(db, otherId)).toEqual([]);
  await deleteBook(db, bookId);
  expect(await listNotes(db, bookId)).toEqual([]);
});
test('vérifier la saisie avant d’enregistrer', () => {
  expect(noteProblem({ text: '', page: '', chapter: '12' })).toBe('Écrivez quelques mots.');
  expect(noteProblem({ text: ' ', page: '', chapter: '' })).toBe('Écrivez quelques mots.');
  expect(noteProblem({ text: 'x', page: '', chapter: '' })).toBeNull();
  expect(noteProblem({ text: 'x', page: 'abc', chapter: '' })).toBe('Cette page n’est pas valide.');
});
