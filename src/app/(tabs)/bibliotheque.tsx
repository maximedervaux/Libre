import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { BookRow, ROW_HEIGHT } from '../../books/BookRow';
import { type Book, listBooks, type Status } from '../../books/books';
import { filterBooks } from '../../books/search';
import { space } from '../../shared/theme';
import { Button } from '../../shared/ui/Button';
import { Empty } from '../../shared/ui/Empty';
import { Field } from '../../shared/ui/Field';
import { Pill } from '../../shared/ui/Pill';
import { Screen } from '../../shared/ui/Screen';
import { Title } from '../../shared/ui/Text';
import { useQuery } from '../../shared/useQuery';

const FILTERS: { label: string; status: Status | null }[] = [
  { label: 'Tous', status: null },
  { label: 'À lire', status: 'toRead' },
  { label: 'En cours', status: 'reading' },
  { label: 'Terminés', status: 'finished' },
];

const renderBook = ({ item }: { item: Book }) => (
  <BookRow id={item.id} title={item.title} author={item.author} cover={item.cover} />
);

const rowLayout = (_: unknown, index: number) => ({
  length: ROW_HEIGHT,
  offset: ROW_HEIGHT * index,
  index,
});

export default function Library() {
  const { data: books } = useQuery(listBooks);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<Status | null>(null);
  const found = useMemo(() => filterBooks(books ?? [], query, status), [books, query, status]);

  return (
    <Screen>
      <View style={styles.header}>
        <Title>Bibliothèque</Title>
        <Button label="Ajouter" onPress={() => router.push('/nouveau')} />
      </View>
      {books?.length === 0 && <Empty>Il n’y a rien ici. C’est voulu.</Empty>}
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
          <FlatList
            data={found}
            keyExtractor={(book) => book.id}
            renderItem={renderBook}
            getItemLayout={rowLayout}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            ListEmptyComponent={<Empty>Aucun livre ne correspond.</Empty>}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.s,
  },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
});
