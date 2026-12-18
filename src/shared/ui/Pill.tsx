import { Pressable, StyleSheet } from 'react-native';
import { colors, space } from '../theme';
import { Muted } from './Text';

/** `disabled`: shown but out of reach for now, in grey. */
type Props = { label: string; selected: boolean; onPress: () => void; disabled?: boolean };

export function Pill({ label, selected, onPress, disabled = false }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      hitSlop={space.s / 2}
      onPress={onPress}
      style={[styles.pill, selected && styles.selected]}
    >
      <Muted style={{ color: selected ? colors.paper : disabled ? colors.muted : colors.ink }}>{label}</Muted>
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
