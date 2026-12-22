import type { CurrentBook } from './activity';
import { cardLabel } from './cardLabel';

type Place = { page?: number; chapter?: string; text?: string };

/** `reached` is the page of the last note with one: that of the bookmark, unless it has none. */
function label(pages: number | null, place: Place | null, reached = place?.page, position: string | null = null) {
  const current = {
    book: { title: 'Dune', author: 'Frank Herbert', pages },
    bookmark: place && { page: null, chapter: null, text: '', ...place },
    progress: reached === undefined ? null : { page: reached, pages },
  } as CurrentBook;
  return cardLabel(current, position);
}

test('sans repère, ou sans nombre de pages : comme avant', () => {
  expect(label(380, null)).toBe('Dune, Frank Herbert');
  expect(label(null, { page: 142, text: 'Le désert' }, 142, '2 sur 3')).toBe(
    'Dune, Frank Herbert, Repère : Page 142, Le désert, 2 sur 3',
  );
});

test('la progression remplace la page du repère, dite une seule fois', () => {
  expect(label(380, { page: 142, text: 'Le désert' }, 142, '2 sur 3')).toBe(
    'Dune, Frank Herbert, Repère : Page 142 sur 380, 37 %, Le désert, 2 sur 3',
  );
  expect(label(380, { page: 142, chapter: '7' })).toBe(
    'Dune, Frank Herbert, Repère : Chapitre 7, Page 142 sur 380, 37 %',
  );
});

test('repère sans page, ou au-delà du total : ce sont deux informations', () => {
  expect(label(380, { chapter: '12' }, 142)).toBe(
    'Dune, Frank Herbert, Repère : Chapitre 12, Page 142 sur 380, 37 %',
  );
  expect(label(380, { page: 500 })).toBe(
    'Dune, Frank Herbert, Repère : Page 500, Page 380 sur 380, 100 %',
  );
});
