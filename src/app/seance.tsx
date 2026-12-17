import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { getBook } from '../books/books';
import { parseMinutes } from '../shared/dates';
import type { Db } from '../shared/db';
import { colors } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Empty } from '../shared/ui/Empty';
import { Field } from '../shared/ui/Field';
import { Screen } from '../shared/ui/Screen';
import { Body, Muted, Title } from '../shared/ui/Text';
import { useQuery } from '../shared/useQuery';
import { elapsed, getTimer, sessionMinutes } from '../timer/timer';
import { useTimer } from '../timer/TimerProvider';

const LONG_SESSION_MINUTES = 3 * 60;

/** Read once from the database, not from the timer context: saving clears it before leaving. */
async function loadSession(db: Db) {
  const timer = await getTimer(db);
  const book = timer && (await getBook(db, timer.bookId));
  return timer && book && { title: book.title, measured: sessionMinutes(elapsed(timer, new Date())) };
}

function leave() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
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

function SessionForm({ title, measured }: { title: string; measured: number }) {
  const { finish, discard } = useTimer();
  const [text, setText] = useState(String(measured));
  const [busy, setBusy] = useState(false);
  const minutes = parseMinutes(text);

  async function close(action: () => Promise<void>, failure: string) {
    if (busy) return;
    setBusy(true); // and stays so once done, while the screen leaves
    try {
      await action();
      leave();
    } catch {
      setBusy(false);
      Alert.alert(failure);
    }
  }

  function save() {
    if (minutes === null) return;
    void close(() => finish(minutes), 'La lecture n’a pas pu être enregistrée.');
  }

  function confirmDiscard() {
    Alert.alert('Ne pas enregistrer cette lecture ?', 'Le temps mesuré sera perdu.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Ne pas enregistrer',
        style: 'destructive',
        onPress: () => void close(discard, 'Le minuteur n’a pas pu être arrêté.'),
      },
    ]);
  }

  return (
    <>
      <Title>{title}</Title>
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
      <Button label="Enregistrer" disabled={minutes === null || busy} onPress={save} />
      <Button label="Ne pas enregistrer" danger disabled={busy} onPress={confirmDiscard} />
    </>
  );
}
