import { useRef } from 'react';
import { Platform, StyleSheet, type TextInputInstance } from 'react-native';
import { colors } from '../shared/theme';
import { Field } from '../shared/ui/Field';
import { Muted } from '../shared/ui/Text';

type Props = {
  value: string;
  onChange: (value: string) => void;
  /** The key of the number pad. */
  onSubmit: () => void;
  /** Why the page cannot be saved. */
  problem: string | null;
  autoFocus?: boolean;
};

/** The one page of a book, as typed: `parsePage` reads it. */
export function PageField({ value, onChange, onSubmit, problem, autoFocus }: Props) {
  const input = useRef<TextInputInstance>(null);
  return (
    <>
      <Field
        ref={input}
        label="Page"
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        keyboardType="number-pad"
        // Adds a key above the iOS number pad, which has no return key.
        returnKeyType="done"
        inputAccessoryViewButtonLabel="Enregistrer"
        autoFocus={autoFocus}
        selectTextOnFocus
        // iOS ignores `selectTextOnFocus` when the focus comes from `autoFocus`.
        onFocus={() => {
          if (Platform.OS === 'ios') input.current?.setSelection(0, value.length);
        }}
        selectionColor={colors.levels[2]} // the digits stay readable once selected
      />
      {problem !== null && (
        <Muted accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.problem}>
          {problem}
        </Muted>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  problem: { color: colors.danger },
});
