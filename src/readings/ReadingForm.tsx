import DateTimePicker from '@react-native-community/datetimepicker';
import { useCallback, useState } from 'react';
import { Keyboard, Platform, StyleSheet, TextInput, View } from 'react-native';
import { formatDate, parseMinutes, toLocalDate } from '../shared/dates';
import { colors, fonts, space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Card } from '../shared/ui/Card';
import { Body, Muted } from '../shared/ui/Text';

type Props = {
  /** A rejection is shown in the form, which keeps what was typed. */
  onSubmit: (date: string, minutes: number) => Promise<void>;
};

export function ReadingForm({ onSubmit }: Props) {
  const [text, setText] = useState('');
  /** Null means today, worked out when saving: the page may stay open past midnight. */
  const [pastDay, setPastDay] = useState<Date | null>(null);
  /** When the picker was opened, null while it is closed. */
  const [openedAt, setOpenedAt] = useState<Date | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const minutes = parseMinutes(text);

  // Stable callbacks: on Android, new ones would open the dialog again.
  const close = useCallback(() => setOpenedAt(null), []);
  const pick = useCallback(
    (_: unknown, day: Date) => {
      setPastDay(toLocalDate(day) === toLocalDate(new Date()) ? null : day);
      // The iOS calendar stays: changing its month also counts as a choice.
      if (Platform.OS === 'android') close();
    },
    [close],
  );

  async function submit() {
    if (minutes === null || saving) return;
    setSaving(true);
    setFailed(false);
    try {
      await onSubmit(toLocalDate(pastDay ?? new Date()), minutes);
      Keyboard.dismiss();
      setText('');
      setPastDay(null);
      close();
    } catch {
      setFailed(true);
    }
    setSaving(false);
  }

  return (
    <Card>
      <View style={styles.sentence}>
        <Body>
          {pastDay ? `Le ${formatDate(toLocalDate(pastDay))}, j’ai lu` : 'Aujourd’hui, j’ai lu'}
        </Body>
        <TextInput
          accessibilityLabel="Minutes lues"
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => void submit()}
          keyboardType="number-pad"
          // The number pad hides "Noter" and has no return key on iOS: this adds one above it.
          returnKeyType="done"
          inputAccessoryViewButtonLabel="Noter"
          maxLength={4}
          cursorColor={colors.ink}
          selectionColor={colors.muted}
          style={styles.input}
        />
        <Body>min</Body>
      </View>
      {openedAt && (
        <DateTimePicker
          value={pastDay ?? openedAt}
          maximumDate={openedAt}
          onValueChange={pick}
          onDismiss={close}
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          locale="fr-FR"
          themeVariant="light"
          accentColor={colors.ink}
        />
      )}
      {failed && (
        <Muted accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>
          La lecture n’a pas pu être enregistrée.
        </Muted>
      )}
      <View style={styles.actions}>
        <Button
          label={openedAt ? 'Fermer le calendrier' : 'Changer la date'}
          onPress={() => {
            Keyboard.dismiss();
            setOpenedAt(openedAt ? null : new Date());
          }}
        />
        <Button
          label="Noter"
          disabled={minutes === null || saving}
          onPress={() => void submit()}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  sentence: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.s },
  input: {
    minWidth: 64,
    minHeight: 44,
    fontFamily: fonts.serif,
    fontSize: 17,
    color: colors.ink,
    borderBottomWidth: 1,
    borderBottomColor: colors.rule,
  },
  error: { color: colors.danger },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: space.s },
});
