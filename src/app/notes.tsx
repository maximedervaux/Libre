import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, StyleSheet } from 'react-native';
import { getBook } from '../books/books';
import { NoteRow } from '../notes/NoteRow';
import { listNotes } from '../notes/notes';
import type { Db } from '../shared/db';
import { leave } from '../shared/leave';
import { Button } from '../shared/ui/Button';
import { Empty } from '../shared/ui/Empty';
import { Screen } from '../shared/ui/Screen';
import { useQuery } from '../shared/useQuery';

async function loadNotes(db: Db, id: string) {
  const book = await getBook(db, id);
  return { book, notes: book ? await listNotes(db, id) : [] };
}

/** All the notes of a book, newest first. */
export default function NotesPage() {
  const params = useLocalSearchParams();
  const id = typeof params.id === 'string' ? params.id : '';
  const { data } = useQuery(useCallback((db: Db) => loadNotes(db, id), [id]));
  return (
    <Screen belowHeader>
      <Stack.Screen options={{ title: 'Notes' }} />
      {data?.book === null && (
        <>
          <Empty>Ce livre n’existe plus.</Empty>
          <Button label="Retour" onPress={leave} />
        </>
      )}
      {data?.book && (
        <FlatList
          data={data.notes}
          keyExtractor={(note) => String(note.id)}
          renderItem={({ item }) => <NoteRow note={item} />}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Empty>Aucune note.</Empty>}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ list: { flexGrow: 1 } });
