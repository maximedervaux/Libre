import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { Book3D } from '../../book3d/Book3D';
import { Halo } from '../../book3d/Halo';
import { deleteBook, getBook, setStatus, type Status } from '../../books/books';
import { coverUri, deleteCover, ensureCover } from '../../books/covers';
import { StatusPicker } from '../../books/StatusPicker';
import { Bookmark } from '../../notes/Bookmark';
import { NoteList } from '../../notes/NoteList';
import { getBookmark, listNotes } from '../../notes/notes';
import { ReadingForm } from '../../readings/ReadingForm';
import { ReadingHistory } from '../../readings/ReadingHistory';
import { addReading, deleteReading, listReadings } from '../../readings/readings';
import type { Db } from '../../shared/db';
import { Button } from '../../shared/ui/Button';
import { Empty } from '../../shared/ui/Empty';
import { Screen } from '../../shared/ui/Screen';
import { Body, Label, Title } from '../../shared/ui/Text';
import { useQuery } from '../../shared/useQuery';
import { BookTimer } from '../../timer/BookTimer';
import { useTimer } from '../../timer/TimerProvider';

async function loadPage(db: Db, id: string) {
  const [book, readings, notes, bookmark] = await Promise.all([
    getBook(db, id), listReadings(db, id), listNotes(db, id), getBookmark(db, id),
  ]);
  return { book, readings, notes, bookmark };
}

export default function BookPage() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams();
  const id = typeof params.id === 'string' ? params.id : '';
  const { data, reload } = useQuery(useCallback((from: Db) => loadPage(from, id), [id]));
  const { reload: reloadTimer } = useTimer();
  const book = data?.book;

  const triedCover = useRef<string | null>(null);
  useEffect(() => {
    if (!book || triedCover.current === book.id) return;
    triedCover.current = book.id; // once per opening, not on every reload
    void ensureCover(db, book).then((saved) => {
      if (saved) reload();
    });
  }, [db, book, reload]);

  async function changeStatus(status: Status) {
    const changed = await setStatus(db, id, status, new Date());
    if (changed && status === 'finished') {
      router.push({ pathname: '/ranger', params: { id, etape: 'general' } });
    }
  }

  async function save(write: () => Promise<void>) {
    try {
      await write();
      reload();
    } catch {
      Alert.alert('La modification n’a pas pu être enregistrée.');
    }
  }

  async function remove() {
    try {
      const latest = await getBook(db, id); // its cover may have arrived since the last read
      await deleteBook(db, id);
      deleteCover(latest?.cover ?? null);
      await reloadTimer(); // the timer goes with its book
      router.dismissTo('/bibliotheque');
    } catch {
      Alert.alert('Le livre n’a pas pu être supprimé.');
    }
  }

  function confirmRemoval() {
    Alert.alert(
      'Supprimer ce livre ?',
      'Ses lectures, ses notes, sa couverture et ses classements seront aussi supprimés.',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer', style: 'destructive', onPress: () => void remove() },
      ],
    );
  }

  const cover = book?.cover ? coverUri(book.cover) : null;
  return (
    <Screen scroll belowHeader>
      <Stack.Screen options={{ title: '' }} />
      {book === null && <Empty>Ce livre n’existe plus.</Empty>}
      {data && book && (
        <>
          {data.bookmark && <Bookmark note={data.bookmark} />}
          <View style={styles.stage}>
            <Halo coverUri={cover} size={380} />
            <Book3D
              coverUri={cover}
              title={book.title}
              author={book.author}
              height={240}
              entrance="open"
            />
          </View>
          <Title>{book.title}</Title>
          {book.author !== '' && <Body>{book.author}</Body>}
          {book.genre !== null && <Label>{book.genre}</Label>}
          <StatusPicker
            value={book.status}
            onChange={(status) => void save(() => changeStatus(status))}
          />
          <BookTimer bookId={id} />
          <ReadingForm
            onSubmit={async (date, minutes) => {
              await addReading(db, id, date, minutes, new Date());
              reload();
            }}
          />
          <NoteList bookId={id} notes={data.notes} />
          <ReadingHistory
            readings={data.readings}
            onDelete={(reading) => void save(() => deleteReading(db, reading))}
          />
          <Button
            label="Modifier"
            onPress={() => router.push({ pathname: '/modifier', params: { id } })}
          />
          <Button label="Supprimer ce livre" danger onPress={confirmRemoval} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: { height: 380, alignItems: 'center', justifyContent: 'center' },
});
