import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, fonts, space } from '../theme';
import { Body } from './Text';

export function TabBar({ state, descriptors, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom }]}>
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const secondary = route.name === 'classement';
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            onPress={() => navigateToTab(route.key)}
            style={styles.tab}
          >
            <Body
              style={[
                secondary && styles.secondary,
                focused && styles.active,
              ]}
            >
              {descriptors[route.key]?.options.title ?? route.name}
            </Body>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.paper,
    borderTopWidth: 1,
    borderTopColor: colors.rule,
    paddingHorizontal: space.s,
  },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  secondary: { fontFamily: fonts.serif, fontSize: 14, color: colors.muted },
  active: { textDecorationLine: 'underline' },
});
