import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { getBook, setStatus, type Status } from '../../books/books';
import { BookHeaderActions } from '../../books/BookHeaderActions';
import { BookStage } from '../../books/BookStage';
import { StatusPicker } from '../../books/StatusPicker';
import { BookmarkCard } from '../../notes/Bookmark';
import { NoteList } from '../../notes/NoteList';
import { getBookmark, listNotes } from '../../notes/notes';
import { getProgress } from '../../notes/progress';
import { ProgressBar } from '../../notes/ProgressBar';
import { AddTimeButton } from '../../readings/AddTimeButton';
import { ReadingHistory } from '../../readings/ReadingHistory';
import { deleteReading, listReadings } from '../../readings/readings';
import type { Db } from '../../shared/db';
import { space } from '../../shared/theme';
import { Empty } from '../../shared/ui/Empty';
import { Screen } from '../../shared/ui/Screen';
import { Body, Label, Title } from '../../shared/ui/Text';
import { useQuery } from '../../shared/useQuery';
import { BookTimer } from '../../timer/BookTimer';

async function loadPage(db: Db, id: string) {
  const [book, readings, notes, bookmark, progress] = await Promise.all([
    getBook(db, id), listReadings(db, id), listNotes(db, id), getBookmark(db, id),
    getProgress(db, id),
  ]);
  return { book, readings, notes, bookmark, progress };
}

export default function BookPage() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams();
  const id = typeof params.id === 'string' ? params.id : '';
  const { data, reload } = useQuery(useCallback((from: Db) => loadPage(from, id), [id]));
  const book = data?.book;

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

  return (
    <Screen scroll belowHeader>
      <Stack.Screen
        options={{
          title: '',
          headerRight: book ? () => <BookHeaderActions id={book.id} /> : undefined,
        }}
      />
      {book === null && <Empty>Ce livre n’existe plus.</Empty>}
      {data && book && (
        <>
          <BookStage book={book} onCoverSaved={reload} />
          <View>
            <Title>{book.title}</Title>
            {book.author !== '' && <Body>{book.author}</Body>}
            {book.genre !== null && <Label style={styles.genre}>{book.genre}</Label>}
          </View>
          <StatusPicker
            value={book.status}
            onChange={(status) => void save(() => changeStatus(status))}
          />
          <View style={styles.actions}>
            <BookTimer bookId={id} />
            <AddTimeButton bookId={id} />
          </View>
          {data.bookmark && (
            <View style={styles.actions}>
              <BookmarkCard note={data.bookmark} />
              {book.status === 'reading' && <ProgressBar progress={data.progress} />}
            </View>
          )}
          <NoteList bookId={id} notes={data.notes} />
          <ReadingHistory
            readings={data.readings}
            onDelete={(reading) => void save(() => deleteReading(db, reading))}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  genre: { marginTop: space.s },
  actions: { gap: space.s },
});
