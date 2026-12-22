import { Text as RNText, type TextProps, StyleSheet } from 'react-native';
import { colors, fonts } from '../theme';

function make(style: object) {
  return function Styled({ style: extra, ...props }: TextProps) {
    return <RNText {...props} style={[style, extra]} />;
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
