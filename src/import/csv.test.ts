import { findSeparator, parseCsv } from './csv';

test('guillemets doublés, séparateur et retour à la ligne dans un champ', () => {
  expect(parseCsv('a,b\n"x, ""y""","un\r\ndeux"\n')).toEqual([['a', 'b'], ['x, "y"', 'un\r\ndeux']]);
  expect(parseCsv('a,b\n"=""978""",""')).toEqual([['a', 'b'], ['="978"', '']]);
});
test.each([['LF', '\n'], ['CRLF', '\r\n'], ['CR', '\r']])('fins de ligne %s, dernière ligne sans fin', (_name, end) => {
  expect(parseCsv(['a;b', '1;2', '', ';', '3;4'].join(end))).toEqual([['a', 'b'], ['1', '2'], ['3', '4']]);
});
test('longueurs inégales : chaque ligne garde ses champs', () => {
  expect(parseCsv('a,b,c\n1\n1,2,3,4\n,,3')).toEqual([['a', 'b', 'c'], ['1'], ['1', '2', '3', '4'], ['', '', '3']]);
});
test('un guillemet au milieu d’un champ est un caractère comme un autre', () => {
  expect(parseCsv('a,b\nLe 6" pouces,x')).toEqual([['a', 'b'], ['Le 6" pouces', 'x']]);
  expect(parseCsv('a,b\n"x" y,z')).toEqual([['a', 'b'], ['x y', 'z']]);
});
test('un guillemet jamais fermé n’avale pas la fin du fichier', () => {
  expect(parseCsv('a,b\n"x,1\ny,2\nz,3')).toEqual([['a', 'b'], ['"x', '1'], ['y', '2'], ['z', '3']]);
});
test('séparateur trouvé dans l’en-tête, hors des guillemets', () => {
  expect(findSeparator('"a,b,c,d";"e";"f"\n1,2,3,4,5,6,7')).toBe(';');
  expect(findSeparator('a\tb')).toBe('\t');
  expect(findSeparator('a,b')).toBe(',');
  expect(findSeparator('')).toBe(',');
});
test('texte vide', () => expect(parseCsv('')).toEqual([]));
