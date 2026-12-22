import DateTimePicker from '@react-native-community/datetimepicker';
import { useCallback, useState } from 'react';
import { Keyboard, Platform, StyleSheet, View } from 'react-native';
import { formatDate } from '../shared/dates';
import { colors, space } from '../shared/theme';
import { Pill } from '../shared/ui/Pill';
import { type DayChoice, dayChoice, dayOf } from './timeChoice';

/** `onChoice` must be stable: on Android, a new callback would open the dialog again. */
type Props = { choice: DayChoice; onChoice: (choice: DayChoice) => void };

function startOf(day: string): Date {
  const [year = 0, month = 0, date = 0] = day.split('-').map(Number);
  return new Date(year, month - 1, date);
}

export function DayPicker({ choice, onChoice }: Props) {
  /** When the calendar was opened, null while it is closed: no day after it can be picked. */
  const [openedAt, setOpenedAt] = useState<Date | null>(null);
  const other = typeof choice === 'object';

  const close = useCallback(() => setOpenedAt(null), []);
  const pick = useCallback(
    (_: unknown, picked: Date) => {
      onChoice(dayChoice(picked, new Date()));
      // The iOS calendar stays: changing its month also counts as a choice.
      if (Platform.OS === 'android') close();
    },
    [close, onChoice],
  );

  function choose(next: DayChoice) {
    close();
    onChoice(next);
  }

  return (
    <>
      <View style={styles.pills}>
        <Pill label="Aujourd’hui" selected={choice === 'today'} onPress={() => choose('today')} />
        <Pill label="Hier" selected={choice === 'yesterday'} onPress={() => choose('yesterday')} />
        <Pill
          label={other ? formatDate(choice.day) : 'Autre jour'}
          selected={other}
          onPress={() => {
            Keyboard.dismiss();
            setOpenedAt(openedAt ? null : new Date());
          }}
        />
      </View>
      {openedAt && (
        <DateTimePicker
          value={startOf(dayOf(choice, openedAt))}
          maximumDate={openedAt}
          onValueChange={pick}
          onDismiss={close}
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          locale="fr-FR"
          themeVariant="light"
          accentColor={colors.ink}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
});
