import { Pressable, StyleSheet, View } from 'react-native';
import { colors, space } from '../theme';
import { Icon } from './Icon';
import { Body, Muted } from './Text';

type Props = { label: string; hint: string; checked: boolean; onPress: () => void };

/** A choice that applies at once. The whole line can be pressed. */
export function Checkbox({ label, hint, checked, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked }}
      onPress={onPress}
      style={({ pressed }) => [styles.line, pressed && styles.pressed]}
    >
      <View style={[styles.box, checked && styles.checked]}>
        {checked && <Icon name="check" color={colors.paper} size={18} />}
      </View>
      <View style={styles.text}>
        <Body>{label}</Body>
        <Muted>{hint}</Muted>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  line: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.m },
  pressed: { opacity: 0.6 },
  box: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.ink,
    borderRadius: 6,
  },
  checked: { backgroundColor: colors.ink },
  text: { flex: 1 },
});
