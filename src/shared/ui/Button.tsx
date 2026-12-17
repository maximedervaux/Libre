import { Pressable, StyleSheet } from 'react-native';
import { colors, space } from '../theme';
import { Icon, type IconName } from './Icon';
import { Body } from './Text';

type Props = {
  label: string;
  onPress: () => void;
  danger?: boolean;
  disabled?: boolean;
  /** Filled: the one main action of a screen. */
  tone?: 'outlined' | 'filled';
  icon?: IconName;
};

export function Button({ label, onPress, danger, disabled, tone = 'outlined', icon }: Props) {
  const color = danger ? colors.danger : colors.ink;
  const filled = tone === 'filled';
  const textColor = filled ? colors.paper : color;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { borderColor: color, opacity: disabled ? 0.4 : pressed ? 0.6 : 1 },
        filled && { backgroundColor: color },
      ]}
    >
      {icon && <Icon name={icon} color={textColor} size={18} />}
      <Body style={[styles.label, { color: textColor }]}>{label}</Body>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    paddingHorizontal: space.m,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s,
    borderWidth: 1,
    borderRadius: 22,
  },
  // In a row, a long label must still wrap at large font sizes.
  label: { flexShrink: 1, textAlign: 'center' },
});
