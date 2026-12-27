import { parseNotes } from './parseNotes';

const at = (day: number) => `2026-12-0${day}T10:00:00.000Z`;
const note = (text: unknown, page: unknown = null, chapter: unknown = null, day = 1) =>
  ({ text, page, chapter, createdAt: at(day), updatedAt: at(9) });
const INVALID = 'Ce fichier n’est pas une sauvegarde Libre valide.';
const OLD = [1, 2, 3, 4];

describe.each(OLD)('version %i', (version) => {
  test('la dernière note qui a une page donne la page, puis les notes sans texte partent', () => {
    const written = note('Beau.', 50, null, 4);
    const notes = [note('', 10), note('', 142, null, 2), note('', null, 'La plage', 3), written];
    expect(parseNotes(notes, version)).toEqual({ notes: [written], currentPage: 50, pageAt: at(4) });
  });
  test('elle compte même sans texte, et l’ordre du fichier fait foi, pas les dates', () => {
    const written = note('Beau.', 50, 'II', 5);
    const notes = [written, note(' ', 142, null, 2), note('', null, 'III', 6)];
    expect(parseNotes(notes, version)).toEqual({ notes: [written], currentPage: 142, pageAt: at(2) });
  });
  test('sans aucune page : ni page, ni instant', () => {
    const written = note('Beau.', null, 'II');
    expect(parseNotes([written, note('', null, 'III')], version)).toEqual({ notes: [written], currentPage: null, pageAt: null });
    expect(parseNotes([], version)).toEqual({ notes: [], currentPage: null, pageAt: null });
  });
  test('une note entièrement vide reste refusée', () => {
    expect(() => parseNotes([note(' ', null, ' ')], version)).toThrow(INVALID);
  });
});

describe('version 5', () => {
  test('les notes sont gardées telles quelles, et ne disent rien de la page', () => {
    const notes = [note('Beau.', 50, 'II'), note('Seule')];
    expect(parseNotes(notes, 5)).toEqual({ notes, currentPage: null, pageAt: null });
  });
  test.each([['', 142, null], [' ', null, 'La plage'], ['', null, null]])(
    'note sans texte (%j, %j, %j) : refusée', (text, page, chapter) =>
      expect(() => parseNotes([note(text, page, chapter)], 5)).toThrow(INVALID));
});

describe.each([...OLD, 5])('version %i, dans tous les cas', (version) => {
  test.each([
    ['pas une liste', {}], ['pas un objet', [null]], ['texte absent', [note(undefined, 1)]],
    ['page 0', [note('x', 0)]], ['page trop grande', [note('x', 100_000)]], ['page décimale', [note('x', 1.5)]],
    ['page en texte', [note('x', '12')]], ['page absente', [{ ...note('x'), page: undefined }]],
    ['chapitre en nombre', [note('x', null, 3)]], ['date fausse', [{ ...note('x'), createdAt: 'hier' }]],
    // Even in a note that would be left aside.
    ['date fausse sans texte', [{ ...note('', version < 5 ? 1 : null), updatedAt: '' }]],
  ])('refuse : %s', (_name, value) => expect(() => parseNotes(value, version)).toThrow(INVALID));
  test('enlève les espaces autour', () => {
    expect(parseNotes([note(' x ', null, ' ')], version).notes).toEqual([note('x')]);
  });
});
