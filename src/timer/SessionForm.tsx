import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState } from 'react';
import { Alert, Keyboard } from 'react-native';
import { NoteInputs } from '../notes/NoteInputs';
import { isBlank, noteProblem, saveNote } from '../notes/notes';
import { parseMinutes } from '../shared/dates';
import { colors } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Field } from '../shared/ui/Field';
import { Body, Muted, Title } from '../shared/ui/Text';
import { useLeaveGuard } from '../shared/useLeaveGuard';
import { useOnce } from '../shared/useOnce';
import { useTimer } from './TimerProvider';

const LONG_SESSION_MINUTES = 3 * 60;

/** `startedAt` names the timer shown: abandoning never stops another. */
type Props = { bookId: string; title: string; measured: number; startedAt: string };

export function SessionForm({ bookId, title, measured, startedAt }: Props) {
  const db = useSQLiteContext();
  const { finish, discard } = useTimer();
  /** Null until the reader types: pressing the notification may still change `measured`. */
  const [typed, setTyped] = useState<string | null>(null);
  const text = typed ?? String(measured);
  const [note, setNote] = useState({ text: '', page: '', chapter: '' });
  const [problem, setProblem] = useState<string | null>(null);
  /** The reading is in the database, its note is not: only the note remains to save. */
  const [recorded, setRecorded] = useState(false);
  const { busy, once } = useOnce();
  /** Not a state: two quick taps would open two alerts on iOS. */
  const asking = useRef(false);
  const leaveNow = useLeaveGuard(!isBlank(note), busy);
  const minutes = parseMinutes(text);
  const ready = recorded || minutes !== null;

  function save() {
    if (!ready) return;
    const found = isBlank(note) ? null : noteProblem(note); // before `finish`: it cannot be redone
    setProblem(found);
    Keyboard.dismiss(); // it could hide a message
    if (found !== null) return;
    let finished = recorded;
    void once(
      async () => {
        if (!finished && minutes !== null) await finish(minutes);
        finished = true;
        if (!isBlank(note)) await saveNote(db, { ...note, bookId }, new Date());
        leaveNow();
      },
      () => {
        setRecorded(finished);
        if (!finished) Alert.alert('La lecture n’a pas pu être enregistrée.');
        else Alert.alert('La lecture est enregistrée, mais pas la note.', 'Vous pouvez réessayer.');
      },
    );
  }

  function abandon() {
    void once(
      async () => {
        await discard(startedAt);
        leaveNow();
      },
      () => Alert.alert('Le minuteur n’a pas pu être arrêté.'),
    );
  }

  function confirmDiscard() {
    if (asking.current) return;
    asking.current = true;
    const loss = isBlank(note)
      ? 'Le temps mesuré sera perdu.'
      : 'Le temps mesuré et la note seront perdus.';
    Alert.alert('Ne pas enregistrer cette lecture ?', loss, [
      {
        text: 'Annuler',
        style: 'cancel',
        onPress: () => {
          asking.current = false;
        },
      },
      {
        text: 'Ne pas enregistrer',
        style: 'destructive',
        onPress: () => {
          asking.current = false;
          abandon();
        },
      },
    ]);
  }

  return (
    <>
      <Title>{title}</Title>
      {!recorded && (
        <>
          <Field
            label="Minutes lues"
            value={text}
            onChangeText={setTyped}
            onSubmitEditing={save}
            keyboardType="number-pad"
            // Adds a key above the iOS number pad, which has no return key.
            returnKeyType="done"
            inputAccessoryViewButtonLabel="Enregistrer"
            maxLength={4}
            selectTextOnFocus
            selectionColor={colors.levels[2]} // the digits stay readable once selected
            style={{ fontSize: 64 }}
          />
          {text !== '' && minutes === null && (
            <Muted accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
              Entre 1 et 1440 minutes.
            </Muted>
          )}
          {measured > LONG_SESSION_MINUTES && (
            <Body>Séance longue. Avez-vous oublié le minuteur ?</Body>
          )}
        </>
      )}
      <Body>Où vous êtes-vous arrêté ?</Body>
      <Muted>Facultatif</Muted>
      <NoteInputs value={note} onChange={setNote} problem={problem} />
      <Button label="Enregistrer" disabled={!ready || busy} onPress={save} />
      {!recorded && (
        <Button label="Ne pas enregistrer" danger disabled={busy} onPress={confirmDiscard} />
      )}
    </>
  );
}
