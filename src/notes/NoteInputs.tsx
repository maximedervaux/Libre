import { useRef } from 'react';
import { StyleSheet, type TextInputInstance } from 'react-native';
import { colors } from '../shared/theme';
import { Field } from '../shared/ui/Field';
import { Muted } from '../shared/ui/Text';
import type { NoteFields } from './notes';

type Props = {
  value: NoteFields;
  onChange: (value: NoteFields) => void;
  /** Why the note cannot be saved. */
  problem: string | null;
};

export function NoteInputs({ value, onChange, problem }: Props) {
  const chapter = useRef<TextInputInstance>(null);
  const text = useRef<TextInputInstance>(null);
  return (
    <>
      <Field
        label="Page"
        value={value.page}
        onChangeText={(page) => onChange({ ...value, page })}
        onSubmitEditing={() => chapter.current?.focus()}
        submitBehavior="submit"
        keyboardType="number-pad"
        // Adds a key above the iOS number pad, which has no return key.
        returnKeyType="next"
        inputAccessoryViewButtonLabel="Suivant"
      />
      <Field
        ref={chapter}
        label="Chapitre"
        value={value.chapter}
        onChangeText={(chapter) => onChange({ ...value, chapter })}
        onSubmitEditing={() => text.current?.focus()}
        submitBehavior="submit"
        returnKeyType="next"
      />
      <Field
        ref={text}
        label="Quelques mots"
        value={value.text}
        onChangeText={(text) => onChange({ ...value, text })}
        multiline
        scrollEnabled={false} // grows instead: the screen scrolls
        style={styles.text}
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
  text: { minHeight: 120, textAlignVertical: 'top' },
  problem: { color: colors.danger },
});
