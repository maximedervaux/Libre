import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, space } from '../theme';

export function Card({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    padding: space.m,
    gap: space.s,
    borderWidth: 1,
    borderColor: colors.rule,
    borderRadius: 20,
  },
});
