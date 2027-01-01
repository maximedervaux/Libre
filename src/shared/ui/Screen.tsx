import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, space } from '../theme';
import { useKeyboardFocus } from '../useKeyboardFocus';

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
        <Scrolling>{children}</Scrolling>
      ) : (
        <View style={[styles.content, styles.fill]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

/** Its height is what the keyboard leaves, and the field being typed stays in view. */
function Scrolling({ children }: { children: ReactNode }) {
  const { room, frame, scroll } = useKeyboardFocus();
  return (
    <View {...frame} style={[styles.fill, { paddingBottom: room.covered }]}>
      <ScrollView
        {...scroll}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content, styles.grow, room.spare > 0 && { paddingBottom: room.spare },
        ]}
      >
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { padding: space.m, gap: space.m },
  grow: { flexGrow: 1 },
  // Bounded height: a list inside must scroll, not grow with its content.
  fill: { flex: 1 },
});
