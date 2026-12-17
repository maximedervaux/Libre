import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { space } from '../theme';
import { Label } from './Text';

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Label accessibilityRole="header">{title}</Label>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.s, marginTop: space.m },
});
