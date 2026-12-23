import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BookRow } from '../books/BookRow';
import type { Book } from '../books/books';
import { space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Label } from '../shared/ui/Text';

/** Drawn all at once, under the ranking: hundreds after an import would freeze the screen. */
const PAGE = 20;

type Props = { books: Book[]; height: number; onPlace: (id: string) => void };

/** The finished books still to rank, twenty at a time. */
export function UnrankedList({ books, height, onPlace }: Props) {
  const [count, setCount] = useState(PAGE);
  return (
    <View style={styles.list}>
      <Label>À classer</Label>
      {books.slice(0, count).map((book) => (
        <BookRow
          key={book.id}
          id={book.id}
          title={book.title}
          author={book.author}
          cover={book.cover}
          height={height}
          onPress={onPlace}
        />
      ))}
      {books.length > count && <Button label="Voir plus" onPress={() => setCount(count + PAGE)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { paddingTop: space.l },
});
