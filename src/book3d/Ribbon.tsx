import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import type { RibbonId } from '../achievements/catalog';

/** Its stripes, side by side: one for a plain ribbon, three for the French flag. None is pale alone: it hangs on paper. */
const STRIPES: Record<RibbonId, string[]> = {
  red: ['#9E2B25'],
  tricolor: ['#2B3A67', '#F7F2E7', '#A23B2A'],
  midnight: ['#23305A'],
  sage: ['#7E9A7A'],
  gold: ['#C9A227'],
  notebook: ['#A9C1DE', '#C0392B', '#A9C1DE', '#A9C1DE', '#A9C1DE'],
  sailor: ['#23305A', '#F7F2E7', '#23305A', '#F7F2E7', '#23305A', '#F7F2E7', '#23305A'],
  ember: ['#F0B03F', '#E2762B', '#BE3B22', '#7A1F1A'],
  mint: ['#6FB79A'],
  copper: ['#B46A3C'],
  pink: ['#D27C95'],
  seasons: ['#6B9E5B', '#E5BE45', '#C4622D', '#5C87AD'],
  academy: ['#1F4D3A', '#C9A227', '#1F4D3A'],
  corgi: ['#E0702C', '#FFF8EC', '#E0702C'],
  imperial: ['#C9A227', '#5B2A6E', '#5B2A6E', '#C9A227'],
};
/** Those whose stripes go across, one under the other. */
const ACROSS: ReadonlySet<RibbonId> = new Set<RibbonId>(['sailor', 'ember']);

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
    <View style={[styles.ribbon, ACROSS.has(ribbon) && styles.across, position]}>
      {STRIPES[ribbon].map((colour, index) => (
        <View key={index} style={[styles.stripe, { backgroundColor: colour }]} />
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
  across: { flexDirection: 'column' },
  stripe: { flex: 1 },
});
