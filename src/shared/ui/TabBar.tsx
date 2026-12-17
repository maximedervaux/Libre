import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { type ReactNode, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  ReduceMotion,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { colors, space } from '../theme';
import { Body } from './Text';

/** An inactive tab: its icon alone. The active one takes the rest of the bar. */
const NARROW = 52;
const PADDING = 6;
const GLIDE = { duration: 250 };
const FADE = { duration: 200, reduceMotion: ReduceMotion.Never };

type Props = BottomTabBarProps & { disabled: boolean };

/** Dark and rounded; the active tab shows its name in a light pill that glides to it. */
export function TabBar({ state, descriptors, navigateToTab, disabled }: Props) {
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  // Index of the active tab, fractional while the pill glides from one tab to another.
  const position = useSharedValue(state.index);
  const fade = useSharedValue(1);
  const wide = Math.max(NARROW, width - 2 * PADDING - (state.routes.length - 1) * NARROW);

  useEffect(() => {
    if (reduced) {
      position.set(state.index);
      fade.set(0);
      fade.set(withTiming(1, FADE));
    } else {
      position.set(withTiming(state.index, GLIDE));
    }
  }, [state.index, reduced, position, fade]);

  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[styles.bar, disabled && styles.disabled]}
    >
      {state.routes.map((route, index) => {
        const options = descriptors[route.key]?.options;
        const title = options?.title ?? route.name;
        const icon = (color: string) => options?.tabBarIcon?.({ focused: false, color, size: 22 });
        const glide = { index, position, fade, wide };
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={title}
            accessibilityState={{ selected: state.index === index, disabled }}
            disabled={disabled}
            onPress={() => navigateToTab(route.key)}
          >
            <Tab {...glide}>
              <Plain {...glide}>
                {icon(colors.paper)}
              </Plain>
              <Highlight {...glide}>
                {icon(colors.ink)}
                <Body
                  // Like the tab bars of iOS and Android, which do not follow the largest fonts.
                  maxFontSizeMultiplier={1.2}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={styles.name}
                >
                  {title}
                </Body>
              </Highlight>
            </Tab>
          </Pressable>
        );
      })}
    </View>
  );
}

type PartProps = {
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

function Tab({ index, position, wide, children }: PartProps) {
  const style = useAnimatedStyle(() => ({
    width: NARROW + nearness(position.get(), index) * (wide - NARROW),
  }));
  return <Animated.View style={[styles.tab, style]}>{children}</Animated.View>;
}

/** The icon alone, which gives way to the pill. */
function Plain({ index, position, children }: PartProps) {
  const style = useAnimatedStyle(() => ({ opacity: 1 - nearness(position.get(), index) }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** The pill with the icon and the name, shown as it reaches the tab. */
function Highlight({ index, position, fade, wide, children }: PartProps) {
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
  bar: {
    flexDirection: 'row',
    padding: PADDING,
    borderRadius: 30,
    backgroundColor: colors.ink,
  },
  disabled: { opacity: 0.5 },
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
  name: { flexShrink: 1, fontSize: 15, color: colors.ink },
});
