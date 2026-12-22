import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { part, settle } from '../timing';
import { timeOf } from '../useDemo';
import type { DemoProps } from './types';

/** A light that spreads behind the book as it lands. */
export function Arrive({ demo, index, box, width }: DemoProps) {
  const size = Math.min(width * 1.3, box.height * 1.9);
  const light = useAnimatedStyle(() => {
    const spread = settle(part(timeOf(demo, index), 200, 1500));
    return { opacity: spread, transform: [{ scale: 0.4 + 0.6 * spread }] };
  });
  return (
    <Animated.View
      style={[
        styles.light,
        { width: size, height: size, left: (width - size) / 2, top: box.center - size / 2 },
        light,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  // The paper in rgba: it fades into the colour of the page.
  light: {
    position: 'absolute',
    experimental_backgroundImage:
      'radial-gradient(closest-side, rgba(247,242,231,0.85) 0%, rgba(247,242,231,0.4) 50%, rgba(247,242,231,0) 100%)',
  },
});
