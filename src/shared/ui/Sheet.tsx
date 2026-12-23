import type { ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { space } from '../theme';
import { Card } from './Card';

type Props = {
  visible: boolean;
  /** Android's back button. */
  onClose: () => void;
  /** iOS only: once the sheet is out of the screen, and another one can come. */
  onGone?: () => void;
  /** Kept while the sheet slides away, so that it does not empty first. */
  children: ReactNode;
  /** Always in view, under the text that scrolls. */
  actions: ReactNode;
};

/** A few words that rise from the bottom of the screen, over what the reader was looking at. */
export function Sheet({ visible, onClose, onGone, children, actions }: Props) {
  const reduced = useReducedMotion();
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduced ? 'fade' : 'slide'}
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
      onDismiss={onGone}
    >
      <View style={styles.backdrop} accessibilityViewIsModal>
        <Card tone="butter" style={[styles.sheet, { paddingBottom: bottom + space.m }]}>
          <ScrollView contentContainerStyle={styles.content}>{children}</ScrollView>
          <View style={styles.actions}>{actions}</View>
        </Card>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(31, 27, 22, 0.4)' },
  sheet: {
    maxHeight: '85%',
    gap: space.m,
    padding: space.l - space.s,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  content: { gap: space.m },
  actions: { gap: space.s },
});
