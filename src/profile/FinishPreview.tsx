import { StyleSheet, View } from 'react-native';
import { Book3D } from '../book3d/Book3D';
import type { Book } from '../books/books';
import { coverUri } from '../books/coverFiles';

type Props = {
  /** The book being read, or null for a « Libre » of its own. */
  book: Book | null;
  height: number;
};

/** The finish chosen, on a book in 3D, turned to show its edge and its ribbon. */
export function FinishPreview({ book, height }: Props) {
  return (
    // Room for the ribbon below and the book's turn.
    <View style={[styles.stage, { height: height * 1.3 }]}>
      <Book3D
        coverUri={book?.cover ? coverUri(book.cover) : null}
        title={book?.title ?? 'Libre'}
        author={book?.author ?? ''}
        height={height}
        entrance="open"
        side="edge"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { alignItems: 'center', justifyContent: 'center' },
});
