import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { colors, space } from '../theme';

/** An inactive tab: its icon alone. The active one takes the rest of the bar. */
export const NARROW = 52;

export type PartProps = {
  index: number;
  position: SharedValue<number>;
  fade: SharedValue<number>;
  wide: number;
  children: ReactNode;
};

/** 1 for the active tab, 0 for the others, in between while the pill glides. */
function nearness(position: number, index: number) {
  'worklet';
  return Math.max(0, 1 - Math.abs(position - index));
}

export function Tab({ index, position, wide, children }: PartProps) {
  const style = useAnimatedStyle(() => ({
    width: NARROW + nearness(position.get(), index) * (wide - NARROW),
  }));
  return <Animated.View style={[styles.tab, style]}>{children}</Animated.View>;
}

/** The icon alone, which gives way to the pill. */
export function Plain({ index, position, children }: PartProps) {
  const style = useAnimatedStyle(() => ({ opacity: 1 - nearness(position.get(), index) }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** The pill with the icon and the name, shown as it reaches the tab. */
export function Highlight({ index, position, fade, wide, children }: PartProps) {
  const style = useAnimatedStyle(() => ({
    opacity: nearness(position.get(), index) * fade.get(),
  }));
  return (
    <Animated.View style={[styles.highlight, style]}>
      {/* As wide as the active tab: the name stays still while the tab grows around it. */}
      <View style={[styles.content, { width: wide }]}>{children}</View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tab: { height: 48, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  highlight: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: colors.paper,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s,
    paddingHorizontal: space.m,
  },
});
