import { suggestPosition } from './suggestPosition';

test.each([
  [['a', 'x', 'b', 'c'], ['a', 'b', 'c'], 1],
  [['x', 'a', 'b'], ['a', 'b'], 0],
  [['a', 'b', 'x'], ['a', 'b'], 2],
  [['x'], [], 0],
  [['a', 'b'], ['a', 'b'], 2], // étape générale passée : en dernier
  [['x', 'autre', 'a'], ['a'], 0], // un livre d’un autre genre ne compte pas
  [['a', 'x', 'b', 'c'], ['c', 'a', 'b'], 2], // ordre du genre différent : avant `b`
])('général %j, genre %j : place %i', (all, genre, expected) =>
  expect(suggestPosition(all, genre, 'x')).toBe(expected));
