import { isBookId } from '../books/books';
import { bookKey, importedId } from './identity';
import { givenNameFirst, parseDate, parseIsbn, parseLine, parsePageCount, parseReview, words } from './values';

const now = new Date('2026-12-23T09:00:00Z');

test('mots d’un en-tête', () => {
  expect(words('Date d`entrée dans Babelio')).toBe('date d entree dans babelio');
  expect(words('ISBN/UID')).toBe('isbn uid');
});
test.each([
  ['="9782070413119"', '9782070413119'], ['=""', null], ['', null], ['978-2-07-041311-9', '9782070413119'],
  ['2070413119', null], ['080442957x', '9780804429573'], ['B003TSEEDY', null], ['SIE89210_5239', null],
  ['9.78207E+12', null],
])('ISBN %s', (field, isbn) => expect(parseIsbn(field)).toBe(isbn));
test.each([['528', 528], ['', null], ['0', null], ['100000', null], ['12.5', null]])(
  'pages %s', (field, pages) => expect(parsePageCount(field)).toBe(pages));

test.each([
  ['jour, à midi ici', '2024/08/23', '2024-08-23T10:00:00.000Z'],
  ['en hiver', '2024-01-05', '2024-01-05T11:00:00.000Z'],
  ['avec une heure', '2026-09-05 13:42:22', '2026-09-05T11:42:22.000Z'],
  ['mois seul', '2024/12', '2024-12-01T11:00:00.000Z'],
  ['année seule', '2021', '2021-01-01T11:00:00.000Z'],
  ['aujourd’hui, avant midi : maintenant', '2026/12/23', now.toISOString()],
  ['demain', '2026/12/24', null], ['nulle', '0000-00-00 00:00:00', null],
  ['impossible', '2024/02/30', null], ['ordre inconnu', '05/09/2026', null], ['vide', '', null],
])('date %s', (_name, field, date) => expect(parseDate(field, now)).toBe(date));

test('titre : entités et espaces', () => {
  expect(parseLine(' Le &quot;Rouge&quot;  &amp; le\nNoir &#233;&#xE9; &inconnu; ')).toBe('Le "Rouge" & le Noir éé &inconnu;');
  expect(parseLine('&amp;lt; &#0;')).toBe('&lt; &#0;');
  expect(parseLine('&constructor; &toString;')).toBe('&constructor; &toString;');
});
test('critique : le HTML devient du texte, les lignes restent', () => {
  expect(parseReview('<div>Un&nbsp;<b>mot</b>.</div><div>Deux<br />trois</div>')).toBe('Un mot.\nDeux\ntrois');
  expect(parseReview('a<br><br><br><br>b')).toBe('a\n\nb');
  expect(parseReview('1 < 2 et <3 &lt;b&gt;')).toBe('1 < 2 et <3 <b>');
  expect(parseReview('<p> </p>')).toBe('');
});
test.each([
  ['Camus Albert', 'Albert Camus'], ['Oates Joyce Carol', 'Joyce Carol Oates'], ['Voltaire', 'Voltaire'],
  ['Le Carré John', 'John Le Carré'], ['Da Costa Mélissa', 'Mélissa Da Costa'],
  ['Saint-Exupéry Antoine de', 'Antoine de Saint-Exupéry'], ['La Fontaine Jean de', 'Jean de La Fontaine'],
  ['Académie française', 'Académie française'], ['Le Corbusier', 'Le Corbusier'],
  ['Goscinny René, Uderzo Albert', 'Goscinny René, Uderzo Albert'], ['', ''], ['de', 'de'],
])('auteur de Babelio : %s', (written, read) => expect(givenNameFirst(written)).toBe(read));

test('identifiant sans ISBN : toujours le même, accepté par la sauvegarde', () => {
  const id = importedId('Thérèse Raquin', 'Émile Zola');
  expect(id).toBe(importedId('therese raquin', 'Zola, Emile'));
  expect(id).toBe('local-g3d9a9snm-import');
  expect(isBookId(id)).toBe(true);
  expect(isBookId(importedId('!!!', ''))).toBe(true);
  expect(importedId('Nana', 'Émile Zola')).not.toBe(id);
  expect(bookKey('!!!', '')).not.toBe(bookKey('???', ''));
});
