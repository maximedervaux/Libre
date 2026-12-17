import { prefill, withEdits } from './bookValues';

const ISBN = '9782266320481';
const found = {
  status: 'found',
  title: 'Dune - tome 1',
  author: 'Frank Herbert',
  genre: 'Science-fiction',
} as const;

describe('prefill', () => {
  it('keeps the ISBN whatever the answer', () => {
    const empty = { title: '', author: '', genre: null, isbn: ISBN };
    expect(prefill(ISBN, null)).toEqual(empty);
    expect(prefill(ISBN, { status: 'notFound' })).toEqual(empty);
    expect(prefill(ISBN, { status: 'unavailable' })).toEqual(empty);
  });

  it('takes title, author and genre from the book found', () => {
    expect(prefill(ISBN, found)).toEqual({
      title: 'Dune - tome 1',
      author: 'Frank Herbert',
      genre: 'Science-fiction',
      isbn: ISBN,
    });
  });
});

describe('withEdits, when the answer comes after an edit', () => {
  const late = prefill(ISBN, found);

  it('keeps the edited field and fills the others', () => {
    expect(withEdits(late, { title: 'Dune' })).toEqual({ ...late, title: 'Dune' });
  });

  it('keeps a field the user emptied, genre included', () => {
    expect(withEdits(late, { author: '', genre: null })).toEqual({
      ...late,
      author: '',
      genre: null,
    });
  });
});
