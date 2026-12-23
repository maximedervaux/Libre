import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { space } from '../theme';
import { Mascot } from './Mascot';
import { Muted } from './Text';

type Props = {
  children: ReactNode;
  /** With the corgi, when there is nothing at all yet: not for a search without a result. */
  mascot?: boolean;
};

export function Empty({ children, mascot }: Props) {
  return (
    <View style={styles.empty}>
      {mascot && <Mascot />}
      <Muted style={styles.text}>{children}</Muted>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.m, padding: space.l },
  text: { textAlign: 'center' },
});
