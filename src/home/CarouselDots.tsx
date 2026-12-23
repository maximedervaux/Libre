import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Extrapolation, interpolate, type SharedValue, useAnimatedStyle,
} from 'react-native-reanimated';
import { colors, space } from '../shared/theme';
import { dotsFit } from './carousel';

const DOT = 6;
const ACTIVE = 18;
const GAP = space.s / 2;

type Props = { scroll: SharedValue<number>; offsets: number[] };

/** Where the carousel is: the dot of the card in view stretches. Decorative: none beats a cut row. */
export function CarouselDots({ scroll, offsets }: Props) {
  const room = useWindowDimensions().width - 2 * space.m;
  if (!dotsFit(offsets.length, room, { dot: DOT, active: ACTIVE, gap: GAP })) return null;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.dots}
    >
      {offsets.map((stop, index) => (
        <Dot key={stop} scroll={scroll} offsets={offsets} index={index} />
      ))}
    </View>
  );
}

function Dot({ scroll, offsets, index }: Props & { index: number }) {
  const style = useAnimatedStyle(() => {
    const position = interpolate(
      scroll.get(), offsets, offsets.map((_, card) => card), Extrapolation.CLAMP,
    );
    const nearness = Math.max(0, 1 - Math.abs(position - index));
    return { width: DOT + nearness * (ACTIVE - DOT), opacity: 0.3 + nearness * 0.7 };
  });
  return <Animated.View style={[styles.dot, style]} />;
}

const styles = StyleSheet.create({
  dots: { flexDirection: 'row', justifyContent: 'center', gap: GAP },
  dot: { height: DOT, borderRadius: DOT / 2, backgroundColor: colors.ink },
});
