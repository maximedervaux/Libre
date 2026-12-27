import { Pressable, StyleSheet, View } from 'react-native';
import { colors, space } from '../theme';
import { Icon } from './Icon';
import { Body, Muted } from './Text';

type Props = { label: string; hint?: string; disabled?: boolean; onPress: () => void };

/** A line of the settings: opens a screen or starts an action. The whole line can be pressed. */
export function SettingsRow({ label, hint, disabled, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.line, { opacity: disabled ? 0.4 : pressed ? 0.6 : 1 }]}
    >
      <View style={styles.text}>
        <Body>{label}</Body>
        {hint !== undefined && <Muted>{hint}</Muted>}
      </View>
      <Icon name="chevron-right" color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  line: {
    minHeight: 44,
    paddingVertical: space.s,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    borderBottomWidth: 1,
    borderBottomColor: colors.rule,
  },
  text: { flex: 1 },
});
