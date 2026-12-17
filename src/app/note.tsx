import { Stack, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, Keyboard } from 'react-native';
import { getBook } from '../books/books';
import { NoteInputs } from '../notes/NoteInputs';
import { deleteNote, getNote, type Note, noteProblem, saveNote } from '../notes/notes';
import type { Db } from '../shared/db';
import { leave } from '../shared/leave';
import { Button } from '../shared/ui/Button';
import { Empty } from '../shared/ui/Empty';
import { Screen } from '../shared/ui/Screen';
import { useOnce } from '../shared/useOnce';
import { useQuery } from '../shared/useQuery';

/** Undefined for a new note. A malformed id gives 0, which no note has. */
function parseId(param: unknown): number | undefined {
  if (param === undefined) return undefined;
  return typeof param === 'string' && /^\d{1,15}$/.test(param) ? Number(param) : 0;
}

async function loadNote(db: Db, bookId: string, id: number | undefined) {
  const book = await getBook(db, bookId);
  if (!book) return { missing: 'Ce livre n’existe plus.' };
  if (id === undefined) return { bookId, note: null };
  const note = await getNote(db, id);
  return note?.bookId === bookId ? { bookId, note } : { missing: 'Cette note n’existe plus.' };
}

export default function NotePage() {
  const params = useLocalSearchParams();
  const bookId = typeof params.bookId === 'string' ? params.bookId : '';
  const id = parseId(params.id);
  const { data } = useQuery(useCallback((db: Db) => loadNote(db, bookId, id), [bookId, id]));
  return (
    <Screen scroll belowHeader>
      <Stack.Screen options={{ title: id === undefined ? 'Nouvelle note' : 'Note' }} />
      {data?.missing !== undefined && (
        <>
          <Empty>{data.missing}</Empty>
          <Button label="Retour" onPress={leave} />
        </>
      )}
      {data?.bookId !== undefined && (
        <NoteForm key={`${data.bookId} ${data.note?.id}`} bookId={data.bookId} note={data.note} />
      )}
    </Screen>
  );
}

function NoteForm({ bookId, note }: { bookId: string; note: Note | null }) {
  const db = useSQLiteContext();
  const [initial] = useState(() => ({
    text: note?.text ?? '',
    page: String(note?.page ?? ''),
    chapter: note?.chapter ?? '',
  }));
  const [fields, setFields] = useState(initial);
  const [problem, setProblem] = useState<string | null>(null);
  const { busy, once } = useOnce();
  const [leaving, setLeaving] = useState(false);
  const edited =
    fields.text !== initial.text ||
    fields.page !== initial.page ||
    fields.chapter !== initial.chapter;

  const allowLeaving = usePreventRemove(edited && !leaving, ({ repeat }) => {
    if (busy) return; // the screen leaves by itself once saved
    Alert.alert('Abandonner les modifications ?', undefined, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Abandonner',
        style: 'destructive',
        onPress: () => {
          setLeaving(true);
          repeat();
        },
      },
    ]);
  });

  function close(write: () => Promise<void>, failure: string) {
    void once(
      async () => {
        await write();
        setLeaving(true);
        allowLeaving();
        leave();
      },
      () => Alert.alert(failure),
    );
  }

  function save() {
    const found = noteProblem(fields);
    setProblem(found);
    if (found !== null) Keyboard.dismiss(); // it could hide the message
    else {
      close(
        () => saveNote(db, { ...fields, bookId, id: note?.id }, new Date()),
        'La note n’a pas pu être enregistrée.',
      );
    }
  }

  function confirmRemoval(id: number) {
    Alert.alert('Supprimer cette note ?', undefined, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: () => close(() => deleteNote(db, id), 'La note n’a pas pu être supprimée.'),
      },
    ]);
  }

  return (
    <>
      <NoteInputs value={fields} onChange={setFields} problem={problem} />
      <Button label="Enregistrer" disabled={busy} onPress={save} />
      {note && (
        <Button label="Supprimer" danger disabled={busy} onPress={() => confirmRemoval(note.id)} />
      )}
    </>
  );
}
