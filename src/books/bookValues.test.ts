import { isPageCount, parsePages, prefill, withEdits } from './bookValues';

const ISBN = '9782266320481';
const found = {
  status: 'found',
  title: 'Dune - tome 1',
  author: 'Frank Herbert',
  genre: 'Science-fiction',
  pages: 928,
} as const;

describe('prefill', () => {
  it('keeps the ISBN whatever the answer', () => {
    const empty = { title: '', author: '', genre: null, pages: '', isbn: ISBN };
    expect(prefill(ISBN, null)).toEqual(empty);
    expect(prefill(ISBN, { status: 'notFound' })).toEqual(empty);
    expect(prefill(ISBN, { status: 'unavailable' })).toEqual(empty);
  });

  it('takes title, author and genre from the book found', () => {
    expect(prefill(ISBN, found)).toEqual({
      title: 'Dune - tome 1',
      author: 'Frank Herbert',
      genre: 'Science-fiction',
      pages: '928',
      isbn: ISBN,
    });
  });
});

describe('prefill, number of pages', () => {
  const unknown = { ...found, pages: null };

  it('falls back on the record of the BnF, Open Library first', () => {
    expect(prefill(ISBN, unknown, 601).pages).toBe('601');
    expect(prefill(ISBN, found, 601).pages).toBe('928');
    expect(prefill(ISBN, unknown).pages).toBe('');
  });

  it('ignores the record while no book is found', () => {
    expect(prefill(ISBN, null, 601).pages).toBe('');
  });
});

describe('parsePages', () => {
  it.each([['', null], ['  ', null], ['1', 1], [' 380 ', 380], ['99999', 99_999]])('« %s » : %s', (typed, pages) => {
    expect(parsePages(typed)).toBe(pages);
  });

  it.each(['0', '-3', '100000', '12,5', '1.5', '1e3', 'abc'])('refuse « %s »', (typed) => {
    expect(() => parsePages(typed)).toThrow('Ce nombre de pages n’est pas valide.');
  });
});

it.each([NaN, Infinity, 0, 1.5, 100_000, '3', null, undefined])('isPageCount refuse %s', (value) => {
  expect(isPageCount(value)).toBe(false);
});

describe('withEdits, when the answer comes after an edit', () => {
  const late = prefill(ISBN, found);

  it('keeps the edited field and fills the others', () => {
    expect(withEdits(late, { title: 'Dune' })).toEqual({ ...late, title: 'Dune' });
  });

  it('keeps the number of pages the user corrected or emptied', () => {
    expect(withEdits(late, { pages: '900' }).pages).toBe('900');
    expect(withEdits(late, { pages: '' }).pages).toBe('');
  });

  it('keeps a field the user emptied, genre included', () => {
    expect(withEdits(late, { author: '', genre: null })).toEqual({
      ...late,
      author: '',
      genre: null,
    });
  });
});
