import { useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getBook } from '../books/books';
import { PageForm } from '../notes/PageForm';
import type { Db } from '../shared/db';
import { leave } from '../shared/leave';
import { colors, space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Empty } from '../shared/ui/Empty';
import { Muted, Title } from '../shared/ui/Text';
import { useQuery } from '../shared/useQuery';

/** The panel "Où en êtes-vous ?", for the book `id`: a sheet as tall as its content. */
export default function CurrentPage() {
  const params = useLocalSearchParams();
  const id = typeof params.id === 'string' ? params.id : '';
  const { data: book } = useQuery(useCallback((db: Db) => getBook(db, id), [id]));
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[styles.sheet, { paddingBottom: bottom + space.m }]}>
      <View>
        <Title accessibilityRole="header">Où en êtes-vous ?</Title>
        {book && <Muted numberOfLines={2}>{book.title}</Muted>}
      </View>
      {book === null && (
        <>
          <Empty>Ce livre n’existe plus.</Empty>
          <Button label="Retour" onPress={leave} />
        </>
      )}
      {book && <PageForm bookId={book.id} currentPage={book.currentPage} />}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { padding: space.m, paddingTop: space.l, gap: space.m, backgroundColor: colors.paper },
});
