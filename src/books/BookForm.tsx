import { useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import { GenrePicker } from '../genres/GenrePicker';
import { colors, space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Field } from '../shared/ui/Field';
import { Muted } from '../shared/ui/Text';
import { type BookValues, withEdits } from './bookValues';

type Props = {
  /** May change while the form is open: only the fields not edited yet follow. */
  initial: BookValues;
  isbnEditable: boolean;
  /** Saves then leaves the screen. A rejection is shown under the form. */
  onSubmit: (values: BookValues) => Promise<void>;
};

export function BookForm({ initial, isbnEditable, onSubmit }: Props) {
  const [edits, setEdits] = useState<Partial<BookValues>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const values = withEdits(initial, edits);

  function change(patch: Partial<BookValues>) {
    setEdits((current) => ({ ...current, ...patch }));
  }

  async function submit() {
    setSaving(true);
    setError(null);
    try {
      await onSubmit(values);
    } catch (reason) {
      Keyboard.dismiss(); // it could hide the message
      setError(reason instanceof Error ? reason.message : 'L’enregistrement a échoué.');
      setSaving(false);
    }
  }

  return (
    <View style={styles.form}>
      <Field label="Titre" value={values.title} onChangeText={(title) => change({ title })} />
      <Field
        label="Auteur (facultatif)"
        value={values.author}
        onChangeText={(author) => change({ author })}
        autoCapitalize="words"
        autoCorrect={false}
      />
      <GenrePicker value={values.genre} onChange={(genre) => change({ genre })} />
      {isbnEditable && (
        <Field
          label="ISBN (facultatif)"
          value={values.isbn}
          onChangeText={(isbn) => change({ isbn })}
          autoCapitalize="characters"
          autoCorrect={false}
          keyboardType="numbers-and-punctuation"
        />
      )}
      {error !== null && (
        <Muted accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Muted>
      )}
      <Button label="Enregistrer" disabled={saving} onPress={() => void submit()} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: space.l },
  error: { color: colors.danger },
});
