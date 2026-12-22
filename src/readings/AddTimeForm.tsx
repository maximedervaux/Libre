import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Keyboard } from 'react-native';
import { colors } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Section } from '../shared/ui/Section';
import { Muted } from '../shared/ui/Text';
import { useLeaveGuard } from '../shared/useLeaveGuard';
import { useOnce } from '../shared/useOnce';
import { DayPicker } from './DayPicker';
import { DurationPicker } from './DurationPicker';
import { addReading } from './readings';
import { type DayChoice, dayOf, type DurationChoice, minutesOf } from './timeChoice';

export function AddTimeForm({ bookId }: { bookId: string }) {
  const db = useSQLiteContext();
  const [duration, setDuration] = useState<DurationChoice>(null);
  const [typed, setTyped] = useState('');
  const [day, setDay] = useState<DayChoice>('today');
  const [failed, setFailed] = useState(false);
  const { busy, once } = useOnce();
  // Two taps redo any choice: leaving asks nothing, except while saving.
  const leaveNow = useLeaveGuard(false, busy);
  const minutes = minutesOf(duration, typed);

  function save() {
    if (minutes === null) return;
    setFailed(false);
    Keyboard.dismiss(); // it could hide the message
    void once(
      async () => {
        const now = new Date(); // "today" is the day of the tap, not of the opening
        await addReading(db, bookId, dayOf(day, now), minutes, now);
        leaveNow();
      },
      () => setFailed(true),
    );
  }

  return (
    <>
      <Section title="Durée">
        <DurationPicker
          choice={duration}
          typed={typed}
          onChoice={setDuration}
          onTyped={setTyped}
          onSubmit={save}
        />
      </Section>
      <Section title="Jour">
        <DayPicker choice={day} onChoice={setDay} />
      </Section>
      {failed && (
        <Muted accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
          Le temps n’a pas pu être enregistré.
        </Muted>
      )}
      <Button label="Enregistrer" tone="filled" disabled={minutes === null || busy} onPress={save} />
    </>
  );
}
