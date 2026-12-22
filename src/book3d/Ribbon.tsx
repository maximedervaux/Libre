import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import type { RibbonId } from '../achievements/catalog';

/** Its stripes, side by side: one for a plain ribbon, three for the French flag. */
const STRIPES: Record<RibbonId, string[]> = {
  red: ['#9E2B25'],
  tricolor: ['#2B3A67', '#F7F2E7', '#A23B2A'],
  midnight: ['#23305A'],
  sage: ['#7E9A7A'],
  gold: ['#C9A227'],
};

// In fractions of the book: how wide, where across from the spine, how far it hangs below,
// and how far up it starts, hidden between the pages.
const SIZE = { width: 0.06, left: 0.74, tucked: 0.04 };
export const RIBBON_HANG = 0.08;

type Props = {
  ribbon: RibbonId;
  /** The book's, seen from the front: the pages are on the right. */
  width: number;
  height: number;
  /** Where the book's top is, in the parent. */
  top?: number;
  /** False under a flat cover, which may be an empty frame: the ribbon starts at its bottom. */
  tucked?: boolean;
};

/** The bookmark's ribbon, hanging below the book. Decorative; drawn before the book, which hides its top. */
export function Ribbon({ ribbon, width, height, top = 0, tucked = true }: Props) {
  const hidden = tucked ? SIZE.tucked : 0;
  const position = {
    left: width * SIZE.left,
    width: width * SIZE.width,
    top: top + height * (1 - hidden),
    height: height * (RIBBON_HANG + hidden),
  };
  return (
    <View style={[styles.ribbon, position]}>
      {STRIPES[ribbon].map((colour) => (
        <View key={colour} style={[styles.stripe, { backgroundColor: colour }]} />
      ))}
    </View>
  );
}

/** The same, sliding out of the pages as `out` goes from 0 to 1. Without it, it simply hangs. */
export function SlidingRibbon({ out, ...ribbon }: Props & { out?: SharedValue<number> }) {
  const { height } = ribbon;
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateY: ((out?.get() ?? 1) - 1) * height * (RIBBON_HANG + SIZE.tucked) }],
  }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, slide]}>
      <Ribbon {...ribbon} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  ribbon: { position: 'absolute', flexDirection: 'row' },
  stripe: { flex: 1 },
});
