import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { openBook } from '../books/BookRow';
import { Bookmark } from '../notes/Bookmark';
import { formatPlace, type Note } from '../notes/notes';
import { space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Cover } from '../shared/ui/Cover';
import { Body, Muted } from '../shared/ui/Text';
import { BookTimer } from '../timer/BookTimer';
import type { CurrentBook } from './activity';

const COVER_WIDTH = 144;
const TEXT_WIDTH = 160;

/** The whole card is one button: its label replaces every text inside. */
function labelOf(title: string, author: string, bookmark: Note | null): string {
  const place = bookmark ? [`Repère : ${formatPlace(bookmark)}`, bookmark.text] : [];
  return [title, author, ...place].filter((part) => part !== '').join(', ');
}

export function CurrentBooks({ books }: { books: CurrentBook[] }) {
  // With a large system font, the text goes under the cover instead of being squeezed.
  const { fontScale, width } = useWindowDimensions();
  const stacked = COVER_WIDTH + TEXT_WIDTH * fontScale + 3 * space.m > width;
  if (books.length === 0) return <Muted>Aucun livre en cours. Prenez votre temps.</Muted>;
  return (
    <View style={styles.books}>
      {books.map(({ book: { id, title, author, cover }, bookmark }) => (
        <View key={id} style={styles.book}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={labelOf(title, author, bookmark)}
            onPress={() => openBook(id)}
            style={[styles.summary, stacked && styles.stacked]}
          >
            <Cover name={cover} title={title} width={COVER_WIDTH} />
            <View style={[styles.text, !stacked && styles.beside]}>
              <View>
                <Body numberOfLines={3}>{title}</Body>
                {author !== '' && <Muted numberOfLines={2}>{author}</Muted>}
              </View>
              {bookmark && <Bookmark note={bookmark} />}
            </View>
          </Pressable>
          <BookTimer bookId={id} />
          <Button label="Noter un temps" onPress={() => openBook(id)} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  books: { gap: space.l },
  book: { gap: space.s },
  summary: { flexDirection: 'row', gap: space.m, paddingBottom: space.s },
  stacked: { flexDirection: 'column' },
  text: { gap: space.m },
  beside: { flex: 1 },
});
