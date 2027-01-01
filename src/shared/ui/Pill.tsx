import { Pressable, StyleSheet } from 'react-native';
import { colors, space } from '../theme';
import { Muted } from './Text';

type Props = { label: string; selected: boolean; onPress: () => void };

export function Pill({ label, selected, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      hitSlop={space.s / 2}
      onPress={onPress}
      style={[styles.pill, selected && styles.selected]}
    >
      <Muted style={{ color: selected ? colors.paper : colors.ink }}>{label}</Muted>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    minHeight: 36,
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.rule,
    borderRadius: 18,
  },
  selected: { backgroundColor: colors.ink, borderColor: colors.ink },
});
