import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import { BookRow } from '../../books/BookRow';
import { rowHeight } from '../../books/rowHeight';
import { type Book, listBooks, type Status } from '../../books/books';
import { filterBooks } from '../../books/search';
import { space } from '../../shared/theme';
import { Empty } from '../../shared/ui/Empty';
import { Field } from '../../shared/ui/Field';
import { IconButton } from '../../shared/ui/IconButton';
import { Pill } from '../../shared/ui/Pill';
import { Screen } from '../../shared/ui/Screen';
import { Title } from '../../shared/ui/Text';
import { useQuery } from '../../shared/useQuery';
import { useTypeface } from '../../shared/useTypeface';

const FILTERS: { label: string; status: Status | null }[] = [
  { label: 'Tous', status: null },
  { label: 'À lire', status: 'toRead' },
  { label: 'En cours', status: 'reading' },
  { label: 'Terminés', status: 'finished' },
  { label: 'Abandonnés', status: 'abandoned' },
];

export default function Library() {
  const { data: books } = useQuery(listBooks);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<Status | null>(null);
  const found = useMemo(() => filterBooks(books ?? [], query, status), [books, query, status]);

  const height = rowHeight(useTypeface(), useWindowDimensions().fontScale);
  const renderBook = useCallback(
    ({ item }: { item: Book }) => (
      <BookRow
        id={item.id}
        title={item.title}
        author={item.author}
        cover={item.cover}
        height={height}
      />
    ),
    [height],
  );
  // Offsets leave the header out: good enough to pick the rows to draw, not for scrollToIndex.
  const rowLayout = useCallback(
    (_: unknown, index: number) => ({ length: height, offset: height * index, index }),
    [height],
  );

  // Scrolls with the rows: with a large system font it can fill the screen on its own.
  const header = (
    <View style={styles.header}>
      <View style={styles.heading}>
        <Title numberOfLines={1} adjustsFontSizeToFit>Bibliothèque</Title>
        <IconButton
          icon="plus"
          label="Ajouter un livre"
          tone="outlined"
          onPress={() => router.push('/scan')}
        />
      </View>
      {books && books.length > 0 && (
        <>
          <Field
            label="Rechercher"
            placeholder="Titre ou auteur"
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            returnKeyType="search"
          />
          <View style={styles.filters}>
            {FILTERS.map((filter) => (
              <Pill
                key={filter.label}
                label={filter.label}
                selected={filter.status === status}
                onPress={() => setStatus(filter.status)}
              />
            ))}
          </View>
        </>
      )}
    </View>
  );

  return (
    <Screen>
      <FlatList
        data={found}
        keyExtractor={(book) => book.id}
        renderItem={renderBook}
        getItemLayout={rowLayout}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.list}
        ListHeaderComponent={header}
        ListEmptyComponent={
          books && (
            <Empty mascot={books.length === 0}>
              {books.length === 0
                ? 'Il n’y a rien ici. C’est voulu.'
                : 'Aucun livre ne correspond.'}
            </Empty>
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 1 },
  header: { gap: space.m, paddingBottom: space.m },
  heading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.s,
  },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
});
