import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { colors } from '../../shared/theme';
import { LEAN, LIFT, shelfLayout, SPINES } from '../shelf';
import { spineAt } from '../timing';
import { type Demo, timeOf } from '../useDemo';
import type { DemoProps } from './types';

const LINE = 3;

/** An empty shelf, where books come to stand one by one. The last leans on the others. */
export function Shelf({ demo, index, height, width }: DemoProps) {
  const { tallest, length, left, bottom, spines } = shelfLayout(height, width);
  return (
    <View style={[styles.shelf, { left, bottom, width: length, height: tallest }]}>
      {spines.map((place, i) => (
        <Spine key={i} {...{ demo, index, place }} order={i} from={tallest * LIFT} />
      ))}
      <View style={styles.line} />
    </View>
  );
}

type SpineProps = {
  demo: Demo;
  index: number;
  order: number;
  place: { left: number; width: number; height: number };
  /** How much higher it starts. */
  from: number;
};

function Spine({ demo, index, order, place, from }: SpineProps) {
  const move = useAnimatedStyle(() => {
    const { opacity, lift, lean } = spineAt(order, timeOf(demo, index));
    return {
      opacity,
      transform: [{ translateY: -from * lift }, { rotate: `${-LEAN * lean}rad` }],
    };
  });
  const look = SPINES[order];
  const band = { height: Math.max(1, place.height * 0.025), backgroundColor: look?.band };
  return (
    <Animated.View
      style={[styles.spine, place, { paddingVertical: place.height * 0.1, backgroundColor: look?.color }, move]}
    >
      <View style={band} />
      <View style={band} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shelf: { position: 'absolute' },
  // It leans around the corner that stays on the shelf.
  spine: {
    position: 'absolute', bottom: 0, borderRadius: 2, justifyContent: 'space-between', transformOrigin: 'left bottom',
  },
  line: {
    position: 'absolute', left: 0, right: 0, bottom: -LINE, height: LINE, borderRadius: LINE / 2,
    backgroundColor: colors.ink,
  },
});
