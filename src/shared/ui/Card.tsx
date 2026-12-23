import type { ReactNode } from 'react';
import { Image, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import grainImage from '../../../assets/grain.png';
import { type Accent, accents, colors, space, sunset } from '../theme';

type Props = {
  children: ReactNode;
  /** A soft grainy colour instead of the outline. Text on it stays ink. */
  tone?: Accent | 'sunset';
  /** On Android, each grain is a picture of its own, about 30 MB: false for cards in a list. */
  grain?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Card({ children, tone, grain = true, style }: Props) {
  if (!tone) return <View style={[styles.card, styles.outlined, style]}>{children}</View>;
  return (
    <View
      style={[
        styles.card,
        styles.toned,
        tone === 'sunset'
          ? { experimental_backgroundImage: sunset }
          : { backgroundColor: accents[tone] },
        style,
      ]}
    >
      {grain && <Image source={grainImage} resizeMode="repeat" style={styles.grain} />}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: space.m, gap: space.s, borderRadius: 20 },
  outlined: { borderWidth: 1, borderColor: colors.rule },
  toned: { overflow: 'hidden' },
  // Larger than any card, which cuts it: Android repeats whole tiles only, and a stretched image
  // draws its tile once.
  grain: { position: 'absolute', top: 0, left: 0, width: 1024, height: 1024, opacity: 0.5 },
});
