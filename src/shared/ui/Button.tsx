import { Pressable, StyleSheet } from 'react-native';
import { colors, space } from '../theme';
import { Body } from './Text';

type Props = { label: string; onPress: () => void; danger?: boolean; disabled?: boolean };

export function Button({ label, onPress, danger, disabled }: Props) {
  const color = danger ? colors.danger : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { borderColor: color, opacity: disabled ? 0.4 : pressed ? 0.6 : 1 },
      ]}
    >
      <Body style={{ color }}>{label}</Body>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    paddingHorizontal: space.m,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 22,
  },
});
