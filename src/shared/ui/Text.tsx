import { Text as RNText, type TextProps, type TextStyle, StyleSheet } from 'react-native';
import { colors, fonts } from '../theme';
import { dress } from '../typeface';
import { useTypeface } from '../useTypeface';

/** Every text of the app, in the font chosen in the settings. */
function make(style: TextStyle) {
  return function Styled({ style: extra, ...props }: TextProps) {
    return <RNText {...props} style={dress(useTypeface(), style, extra)} />;
  };
}

const styles = StyleSheet.create({
  hero: { fontFamily: fonts.serif, fontSize: 64, color: colors.ink },
  title: { fontFamily: fonts.serif, fontSize: 32, color: colors.ink },
  body: { fontFamily: fonts.serif, fontSize: 17, lineHeight: 25, color: colors.ink },
  muted: { fontFamily: fonts.serif, fontSize: 15, lineHeight: 22, color: colors.muted },
  label: {
    fontFamily: fonts.mono,
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: colors.muted,
  },
});

export const Hero = make(styles.hero);
export const Title = make(styles.title);
export const Body = make(styles.body);
export const Muted = make(styles.muted);
export const Label = make(styles.label);
