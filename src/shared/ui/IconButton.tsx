import { Pressable, StyleSheet } from 'react-native';
import { colors } from '../theme';
import { Icon, type IconName } from './Icon';

type Props = {
  icon: IconName;
  /** Read by screen readers: the button shows no text. */
  label: string;
  onPress: () => void;
  /** Bare: no outline, for a small action repeated down a list. */
  tone?: 'filled' | 'outlined' | 'bare';
  disabled?: boolean;
  /** For the few actions of a screen seen from afar. */
  large?: boolean;
};

const SIZE = 48;
const LARGE = 72;

export function IconButton({ icon, label, onPress, tone = 'filled', disabled, large }: Props) {
  const filled = tone === 'filled';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        large && styles.large,
        filled && styles.filled,
        tone === 'bare' && styles.bare,
        { opacity: disabled ? 0.4 : pressed ? 0.6 : 1 },
      ]}
    >
      <Icon name={icon} color={filled ? colors.paper : colors.ink} size={tone === 'bare' ? 18 : large ? 32 : 22} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 1,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  large: { width: LARGE, height: LARGE, borderRadius: LARGE / 2 },
  filled: { backgroundColor: colors.ink },
  bare: { borderWidth: 0 },
});
