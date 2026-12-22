import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  ReduceMotion,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../theme';
import { Highlight, NARROW, Plain, Tab } from './TabParts';
import { Body } from './Text';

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
  /** The tab already shown: the first one appears without a fade. */
  const shown = useRef(state.index);
  const wide = Math.max(NARROW, width - 2 * PADDING - (state.routes.length - 1) * NARROW);

  useEffect(() => {
    if (shown.current === state.index) return;
    shown.current = state.index;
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
              {/* Before the bar is measured, the pill would be squeezed to a single tab. */}
              {width > 0 && (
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
              )}
            </Tab>
          </Pressable>
        );
      })}
    </View>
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
  name: { flexShrink: 1, fontSize: 15, color: colors.ink },
});
