import type { ComponentProps } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { colors, fonts, space } from '../theme';
import { dress } from '../typeface';
import { useTypeface } from '../useTypeface';
import { Label } from './Text';

type Props = ComponentProps<typeof TextInput> & { label: string };

export function Field({ label, style, ...props }: Props) {
  const typeface = useTypeface();
  return (
    <View style={styles.field}>
      <Label>{label}</Label>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        cursorColor={colors.ink}
        selectionColor={colors.muted}
        {...props}
        style={dress(typeface, styles.input, style)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space.s },
  input: {
    minHeight: 44,
    fontFamily: fonts.serif,
    fontSize: 17,
    color: colors.ink,
    borderBottomWidth: 1,
    borderBottomColor: colors.rule,
  },
});
