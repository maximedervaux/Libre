import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { space } from '../theme';
import { Label } from './Text';

type Props = {
  title: string;
  children: ReactNode;
  /** A link at the end of the title line, or under the title when large text leaves no room. */
  action?: ReactNode;
};

export function Section({ title, children, action }: Props) {
  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <Label accessibilityRole="header">{title}</Label>
        {action}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.s, marginTop: space.m },
  heading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: space.s,
  },
});
