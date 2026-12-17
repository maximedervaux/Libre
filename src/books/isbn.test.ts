import { normalizeIsbn } from './isbn';

test.each([
  ['9782070360024', '9782070360024'], ['979-10-323-0569-0', '9791032305690'],
  [' 978 2 07 036002 4 ', '9782070360024'], ['2-07-036002-4', '9782070360024'],
  ['080442957X', '9780804429573'], ['080442957x', '9780804429573'],
])('accepte %s', (input, expected) => expect(normalizeIsbn(input)).toBe(expected));
test.each(['9782070360025', '2070360025', '3561302505220', '978207036002', '', 'abc'])(
  'refuse %s', (input) => expect(normalizeIsbn(input)).toBeNull());
