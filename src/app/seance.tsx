import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, Keyboard } from 'react-native';
import { getBook } from '../books/books';
import { NoteInputs } from '../notes/NoteInputs';
import { isBlank, noteProblem, saveNote } from '../notes/notes';
import { parseMinutes } from '../shared/dates';
import type { Db } from '../shared/db';
import { leave } from '../shared/leave';
import { colors } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Empty } from '../shared/ui/Empty';
import { Field } from '../shared/ui/Field';
import { Screen } from '../shared/ui/Screen';
import { Body, Muted, Title } from '../shared/ui/Text';
import { useOnce } from '../shared/useOnce';
import { useQuery } from '../shared/useQuery';
import { elapsed, getTimer, sessionMinutes } from '../timer/timer';
import { useTimer } from '../timer/TimerProvider';

const LONG_SESSION_MINUTES = 3 * 60;

/** Read once from the database, not from the timer context: saving clears it before leaving. */
async function loadSession(db: Db) {
  const timer = await getTimer(db);
  const book = timer && (await getBook(db, timer.bookId));
  return (
    timer &&
    book && {
      bookId: book.id,
      title: book.title,
      measured: sessionMinutes(elapsed(timer, new Date())),
    }
  );
}

export default function Session() {
  const { data: session } = useQuery(loadSession);
  return (
    <Screen scroll belowHeader>
      <Stack.Screen options={{ title: 'Fin de la lecture' }} />
      {session === null && (
        <>
          <Empty>Aucune lecture en cours.</Empty>
          <Button label="Retour" onPress={leave} />
        </>
      )}
      {session && <SessionForm {...session} />}
    </Screen>
  );
}

type Props = { bookId: string; title: string; measured: number };

function SessionForm({ bookId, title, measured }: Props) {
  const db = useSQLiteContext();
  const { finish, discard } = useTimer();
  const [text, setText] = useState(String(measured));
  const [note, setNote] = useState({ text: '', page: '', chapter: '' });
  const [problem, setProblem] = useState<string | null>(null);
  /** The reading is in the database, its note is not: only the note remains to save. */
  const [recorded, setRecorded] = useState(false);
  const { busy, once } = useOnce();
  const minutes = parseMinutes(text);

  function save() {
    if (minutes === null) return;
    const found = isBlank(note) ? null : noteProblem(note); // before `finish`: it cannot be redone
    setProblem(found);
    Keyboard.dismiss(); // it could hide a message
    if (found !== null) return;
    let finished = recorded;
    void once(
      async () => {
        if (!finished) await finish(minutes);
        finished = true;
        if (!isBlank(note)) await saveNote(db, { ...note, bookId }, new Date());
        leave();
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
        await discard();
        leave();
      },
      () => Alert.alert('Le minuteur n’a pas pu être arrêté.'),
    );
  }

  function confirmDiscard() {
    const loss = isBlank(note)
      ? 'Le temps mesuré sera perdu.'
      : 'Le temps mesuré et la note seront perdus.';
    Alert.alert('Ne pas enregistrer cette lecture ?', loss, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Ne pas enregistrer', style: 'destructive', onPress: abandon },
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
            onChangeText={setText}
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
      <Button label="Enregistrer" disabled={minutes === null || busy} onPress={save} />
      {!recorded && (
        <Button label="Ne pas enregistrer" danger disabled={busy} onPress={confirmDiscard} />
      )}
    </>
  );
}
