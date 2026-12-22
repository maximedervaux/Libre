import { StyleSheet, type TextStyle } from 'react-native';
import { dyslexicWidth } from '../test/openDyslexic';
import { fonts } from './theme';
import { dress, DYSLEXIC, lineOf, USUAL } from './typeface';

/** Ascent and descent of OpenDyslexic, from its `hhea` table. */
const NATURAL = 1.3 + 0.52;

const body = { fontFamily: fonts.serif, fontSize: 17, lineHeight: 25 };
const dressed = (base: TextStyle, extra?: TextStyle) =>
  StyleSheet.flatten(dress(DYSLEXIC, base, extra))!;

test('la police habituelle ne change rien', () => {
  const extra = { fontSize: 19 };
  expect(dress(USUAL, body, extra)).toEqual([body, extra]);
  expect(lineOf(USUAL, 17, 25)).toBe(25);
});

test('police adaptée : un autre dessin, à la même hauteur de lettre, sans rogner les accents', () => {
  const { fontFamily, fontSize, lineHeight } = dressed(body);
  expect(fontFamily).toBe('OpenDyslexic');
  // The x-height of Georgia is 0.481 of its size, that of OpenDyslexic 0.56.
  expect(Number(fontSize) * 0.56).toBeCloseTo(17 * 0.481, 0);
  expect(lineHeight).toBeGreaterThanOrEqual(Number(fontSize) * NATURAL);
});

test('la taille et la couleur propres à un texte sont gardées', () => {
  const { fontSize, lineHeight, color } = dressed(body, { fontSize: 40, lineHeight: 100, color: 'red' });
  expect(fontSize).toBeCloseTo(34);
  expect(lineHeight).toBe(100);
  expect(color).toBe('red');
});

test('sans interligne demandé, la police garde le sien', () => {
  expect(dressed({ fontFamily: fonts.serif, fontSize: 32 })).not.toHaveProperty('lineHeight');
});

test('les chiffres du minuteur gardent leur place, les libellés ne s’espacent pas deux fois', () => {
  const label = dressed({ fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1.5 });
  expect(label).toMatchObject({ fontFamily: 'OpenDyslexic', fontVariant: ['tabular-nums'], letterSpacing: 0 });
  expect(dressed(body, { fontFamily: fonts.mono }).fontVariant).toEqual(['tabular-nums']);
  expect(dressed(body).fontVariant).toBeUndefined();
});

test('« Libre » tient sur la couverture du livre de la présentation', () => {
  // Of a book of height 1: 0.66 wide, with a margin of 1/15 on each side.
  const room = 0.66 - 2 / 15;
  expect(dyslexicWidth('Libre', DYSLEXIC.coverTitle * DYSLEXIC.size)).toBeLessThan(room);
});
