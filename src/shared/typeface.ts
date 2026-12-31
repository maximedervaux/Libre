import { type StyleProp, StyleSheet, type TextStyle } from 'react-native';
import { fonts } from './theme';

/** How the texts of the app are drawn: everything that depends on the font chosen in the settings. */
export type Typeface = {
  dyslexic: boolean;
  /** Of every font size asked for by a style. */
  size: number;
  /** The least height of a line, against the size drawn: under it, accents would be cut. */
  leading: number;
  /** How wide a text is, against the usual font. */
  width: number;
  /** Between the letters, against the size drawn. */
  spacing: number;
  /** Size of « Libre » on the cover of the presentation's book, against the height of the book. */
  coverTitle: number;
};

export const DYSLEXIC_FONT = 'AtkinsonHyperlegibleNext';

export const USUAL: Typeface = {
  dyslexic: false, size: 1, leading: 0, width: 1, spacing: 0, coverTitle: 0.17,
};
/** Drawn at 97 %, its letters are as tall as Georgia's. Spaced a little, it is no wider. */
export const DYSLEXIC: Typeface = {
  dyslexic: true, size: 0.97, leading: 1.3, width: 1, spacing: 0.04, coverTitle: 0.17,
};

/** Height of a line of text whose style asks for `fontSize` and `lineHeight`. */
export function lineOf({ size, leading }: Typeface, fontSize: number, lineHeight = 0): number {
  return Math.max(lineHeight, fontSize * size * leading);
}

/** The style of a text in this typeface. Sizes are written for the usual font, everywhere. */
export function dress(
  typeface: Typeface, base: TextStyle, extra?: StyleProp<TextStyle>,
): StyleProp<TextStyle> {
  if (!typeface.dyslexic) return [base, extra];
  const style = StyleSheet.flatten([base, extra]) ?? {};
  const { fontFamily, fontSize = 14, lineHeight } = style;
  return {
    ...style,
    fontFamily: DYSLEXIC_FONT,
    fontSize: fontSize * typeface.size,
    // Instead of the spacing of the style, made for the fixed-width font.
    letterSpacing: fontSize * typeface.size * typeface.spacing,
    ...(lineHeight !== undefined && { lineHeight: lineOf(typeface, fontSize, lineHeight) }),
    // Stands in for the fixed-width font too: the digits of the timer must not move.
    ...(fontFamily === fonts.mono && { fontVariant: ['tabular-nums'] as const }),
  };
}
