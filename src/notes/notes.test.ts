import { addBook, deleteBook } from '../books/books';
import type { Db } from '../shared/db';
import { openTestDb } from '../test/openTestDb';
import {
  deleteNote, formatPlace, getBookmark, getNote, isBlank, listNotes, noteProblem, saveNote,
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
test('une page seule suffit, une note vide non', async () => {
  await saveNote(db, note('', '12'), now);
  await expect(saveNote(db, note(' \n '), now)).rejects.toThrow('Écrivez quelques mots, une page ou un chapitre.');
});
test.each(['0', '-3', '12,5', 'abc'])('refuse la page « %s »', (page) =>
  expect(saveNote(db, note('x', page), now)).rejects.toThrow('Cette page n’est pas valide.'));
test('le repère est la dernière note située', async () => {
  expect(await getBookmark(db, bookId)).toBeNull();
  await saveNote(db, note('', '80'), now);
  await saveNote(db, note('à relire', '', '12'), now);
  await saveNote(db, note('sans lieu'), now);
  expect(await getBookmark(db, bookId)).toMatchObject({ chapter: '12', text: 'à relire' });
});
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
  await saveNote(db, note('', page), now);
  expect(await listNotes(db, bookId)).toMatchObject([{ text: '', page: Number(page) }]);
});
test.each(['100000', '9007199254740993', '1e3', '0x10', '1 2'])('refuse aussi la page « %s »', (page) =>
  expect(saveNote(db, note('x', page), now)).rejects.toThrow('Cette page n’est pas valide.'));
test('une modification refusée ne change rien', async () => {
  await saveNote(db, note('x', '12'), now);
  const [saved] = await listNotes(db, bookId);
  await expect(saveNote(db, { ...note(''), id: saved!.id }, later)).rejects.toThrow('Écrivez');
  expect(await getNote(db, saved!.id)).toEqual(saved);
});
test('modifier une note supprimée échoue, sans en créer une autre', async () => {
  await expect(saveNote(db, { ...note('x'), id: 99 }, now)).rejects.toThrow('Cette note n’existe plus.');
  expect(await listNotes(db, bookId)).toEqual([]);
  expect(await getNote(db, 99)).toBeNull();
});
test('modifier garde le livre d’origine et la place du repère', async () => {
  await saveNote(db, note('', '80'), now);
  await saveNote(db, note('', '90'), now);
  const [, first] = await listNotes(db, bookId);
  await saveNote(db, { ...note('relu', '81'), id: first!.id, bookId: otherId }, later);
  expect(await getNote(db, first!.id)).toMatchObject({ bookId, page: 81 });
  expect(await getBookmark(db, bookId)).toMatchObject({ page: 90 });
});
test('chaque livre a ses notes, supprimées avec lui', async () => {
  await saveNote(db, note('', '80'), now);
  expect(await listNotes(db, otherId)).toEqual([]);
  expect(await getBookmark(db, otherId)).toBeNull();
  await deleteBook(db, bookId);
  expect(await listNotes(db, bookId)).toEqual([]);
});
test('vérifier la saisie avant d’enregistrer', () => {
  expect(isBlank({ text: ' \n', page: ' ', chapter: '' })).toBe(true);
  expect(isBlank({ text: '', page: 'abc', chapter: '' })).toBe(false);
  expect(noteProblem({ text: '', page: '', chapter: '12' })).toBeNull();
  expect(noteProblem({ text: '', page: 'abc', chapter: '' })).toBe('Cette page n’est pas valide.');
});
