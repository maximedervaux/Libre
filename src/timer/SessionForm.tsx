import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState } from 'react';
import { Alert, Keyboard } from 'react-native';
import { saveNote } from '../notes/notes';
import { INVALID_PAGE, parsePage, setCurrentPage } from '../notes/progress';
import { parseMinutes } from '../shared/dates';
import { Button } from '../shared/ui/Button';
import { Title } from '../shared/ui/Text';
import { useLeaveGuard } from '../shared/useLeaveGuard';
import { useOnce } from '../shared/useOnce';
import { saveSession } from './saveSession';
import { SessionDetails } from './SessionDetails';
import { SessionMinutes } from './SessionMinutes';
import { useTimer } from './TimerProvider';

/** `startedAt` names the timer shown: abandoning never stops another. */
type Props = {
  bookId: string;
  title: string;
  currentPage: number | null;
  measured: number;
  startedAt: string;
};

export function SessionForm({ bookId, title, currentPage, measured, startedAt }: Props) {
  const db = useSQLiteContext();
  const { finish, discard } = useTimer();
  /** Null until the reader types: pressing the notification may still change `measured`. */
  const [typed, setTyped] = useState<string | null>(null);
  const text = typed ?? String(measured);
  const [details, setDetails] = useState({ page: '', words: '' });
  const [problem, setProblem] = useState<string | null>(null);
  /** The reading is in the database, the rest is not: only the rest remains to save. */
  const [recorded, setRecorded] = useState(false);
  const { busy, once } = useOnce();
  /** Not a state: two quick taps would open two alerts on iOS. */
  const asking = useRef(false);
  const page = parsePage(details.page);
  const noted = details.words.trim() !== '';
  const edited = page !== null || noted;
  const leaveNow = useLeaveGuard(edited, busy);
  const minutes = parseMinutes(text);
  const ready = recorded || minutes !== null;

  function save() {
    if (!ready) return;
    setProblem(page === undefined ? INVALID_PAGE : null); // before `finish`: it cannot be redone
    Keyboard.dismiss(); // it could hide a message
    if (page === undefined) return;
    const now = new Date();
    const note = { bookId, text: details.words, page: details.page, chapter: '' };
    let finished = recorded;
    void once(
      async () => {
        await saveSession(
          {
            reading: async () => {
              if (minutes !== null) await finish(minutes);
              finished = true;
            },
            // Left empty, the page does not change.
            page: page === null ? null : () => setCurrentPage(db, bookId, page, now),
            note: noted ? () => saveNote(db, note, now) : null,
          },
          recorded,
        );
        leaveNow();
      },
      () => {
        setRecorded(finished);
        if (!finished) Alert.alert('La lecture n’a pas pu être enregistrée.');
        else Alert.alert('La lecture est enregistrée, mais pas le reste.', 'Vous pouvez réessayer.');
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
    const loss = edited
      ? 'Le temps mesuré et votre saisie seront perdus.'
      : 'Le temps mesuré sera perdu.';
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
        <SessionMinutes
          value={text}
          onChange={setTyped}
          onSubmit={save}
          valid={minutes !== null}
          measured={measured}
        />
      )}
      <SessionDetails
        value={details}
        onChange={setDetails}
        onSubmit={save}
        problem={problem}
        currentPage={currentPage}
      />
      <Button label="Enregistrer" disabled={!ready || busy} onPress={save} />
      {!recorded && (
        <Button label="Ne pas enregistrer" danger disabled={busy} onPress={confirmDiscard} />
      )}
    </>
  );
}
