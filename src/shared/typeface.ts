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
  /** Size of « Libre » on the cover of the presentation's book, against the height of the book. */
  coverTitle: number;
};

export const DYSLEXIC_FONT = 'OpenDyslexic';

export const USUAL: Typeface = { dyslexic: false, size: 1, leading: 0, width: 1, coverTitle: 0.17 };
/** Its letters are larger: drawn at 85 %, they are as tall as Georgia's, and still a third wider. */
export const DYSLEXIC: Typeface = {
  dyslexic: true, size: 0.85, leading: 1.82, width: 1.4, coverTitle: 0.155,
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
    // Its letters are already far apart.
    letterSpacing: 0,
    ...(lineHeight !== undefined && { lineHeight: lineOf(typeface, fontSize, lineHeight) }),
    // Stands in for the fixed-width font too: the digits of the timer must not move.
    ...(fontFamily === fonts.mono && { fontVariant: ['tabular-nums'] as const }),
  };
}
