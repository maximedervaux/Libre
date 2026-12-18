import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Book3D } from '../book3d/Book3D';
import { Halo } from '../book3d/Halo';
import { type Book, isbnOf } from './books';
import { coverUri } from './coverFiles';
import { ensureCover } from './covers';
import { knownCover } from './lookup';
import { coverUrl } from './openLibrary';

const STAGE = 380;

/**
 * The book in 3D on its halo. Without a saved cover, it downloads one, and meanwhile shows the
 * image found when the book was added, otherwise Open Library's: the book does not stay plain for
 * seconds. If that one is missing, the title shows.
 */
export function BookStage({ book, onCoverSaved }: { book: Book; onCoverSaved: () => void }) {
  const db = useSQLiteContext();
  const tried = useRef<string | null>(null);
  useEffect(() => {
    if (tried.current === book.id) return;
    tried.current = book.id; // once per opening, not on every reload
    void ensureCover(db, book).then((saved) => {
      if (saved) onCoverSaved();
    });
  }, [db, book, onCoverSaved]);

  const isbn = isbnOf(book.id);
  const cover = book.cover ? coverUri(book.cover) : isbn ? (knownCover(isbn) ?? coverUrl(isbn)) : null;
  return (
    <View style={styles.stage}>
      <Halo coverUri={cover} size={STAGE} />
      <Book3D coverUri={cover} title={book.title} author={book.author} height={240} entrance="open" />
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { height: STAGE, alignItems: 'center', justifyContent: 'center' },
});
