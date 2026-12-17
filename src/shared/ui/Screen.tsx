import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, space } from '../theme';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  /** For a screen of the stack: its header covers the top inset, and no tab bar covers the bottom. */
  belowHeader?: boolean;
};

export function Screen({ children, scroll, belowHeader }: Props) {
  return (
    <SafeAreaView
      style={styles.screen}
      edges={[belowHeader ? 'bottom' : 'top', 'left', 'right']}
    >
      {scroll ? (
        <ScrollView
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, styles.grow]}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.fill]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { padding: space.m, gap: space.m },
  grow: { flexGrow: 1 },
  // Bounded height: a list inside must scroll, not grow with its content.
  fill: { flex: 1 },
});
