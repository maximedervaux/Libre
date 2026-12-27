import type { CurrentBook } from './activity';
import { cardLabel } from './cardLabel';

function label(page: number | null, pages: number | null, position: string | null = null, author = 'Voltaire') {
  const current = {
    book: { title: 'Candide', author },
    progress: page === null ? null : { page, pages },
  } as CurrentBook;
  return cardLabel(current, position);
}

test('sans page : le titre et l’auteur', () => {
  expect(label(null, 380)).toBe('Candide, Voltaire');
  expect(label(null, null, '2 sur 3', '')).toBe('Candide, 2 sur 3');
});

test('avec un total : la page et le pourcentage', () => {
  expect(label(142, 380)).toBe('Candide, Voltaire, Page 142 sur 380, 37 %');
  expect(label(142, 380, '2 sur 3')).toBe('Candide, Voltaire, Page 142 sur 380, 37 %, 2 sur 3');
});

test('sans total : la page seule', () => {
  expect(label(142, null)).toBe('Candide, Voltaire, Page 142');
});

test('au-delà du total : la dernière page', () => {
  expect(label(500, 380)).toBe('Candide, Voltaire, Page 380 sur 380, 100 %');
});
