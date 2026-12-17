import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Book3D } from '../book3d/Book3D';
import { Halo } from '../book3d/Halo';
import { BookForm } from '../books/BookForm';
import { addBook, getBook } from '../books/books';
import { prefill } from '../books/bookValues';
import { ensureCover } from '../books/covers';
import { normalizeIsbn } from '../books/isbn';
import { findCover, lookupBook } from '../books/lookup';
import type { Lookup } from '../books/openLibrary';
import { SearchMessage } from '../books/SearchMessage';
import { Screen } from '../shared/ui/Screen';

export default function NewBook() {
  const params = useLocalSearchParams();
  const isbn = typeof params.isbn === 'string' ? normalizeIsbn(params.isbn) : null;
  return (
    <Screen scroll belowHeader>
      <Stack.Screen options={{ title: 'Nouveau livre' }} />
      {/* Another ISBN is another book: nothing of the previous one may stay. */}
      <NewBookForm key={isbn} isbn={isbn} />
    </Screen>
  );
}

function NewBookForm({ isbn }: { isbn: string | null }) {
  const db = useSQLiteContext();
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [foundCover, setFoundCover] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  /** Another ISBN is in the field, and no book was filled in: the search is about another book. */
  const [corrected, setCorrected] = useState(false);

  useEffect(() => {
    if (isbn === null) return;
    let active = true;
    void lookupBook(isbn).then((result) => {
      if (active) setLookup(result);
    });
    void findCover(isbn).then((url) => {
      if (active) setFoundCover((previous) => url ?? previous);
    });
    return () => {
      active = false;
    };
  }, [isbn, attempt]);

  function retry() {
    setLookup(null);
    setAttempt((count) => count + 1);
  }

  const initial = prefill(isbn ?? '', corrected ? null : lookup);
  const cover = corrected ? null : foundCover;

  return (
    <>
      {isbn !== null && (
        <>
          <View style={styles.stage}>
            <Halo coverUri={cover} size={380} />
            <Book3D
              coverUri={cover}
              title={initial.title || 'Nouveau livre'}
              author={initial.author}
              height={240}
              entrance="scan"
            />
          </View>
          <SearchMessage status={corrected ? null : (lookup?.status ?? 'searching')} onRetry={retry} />
        </>
      )}
      <BookForm
        initial={initial}
        isbnEditable
        onIsbnEdit={(typed) => {
          // A book already filled in stays.
          if (lookup?.status !== 'found' || corrected) setCorrected(normalizeIsbn(typed) !== isbn);
        }}
        onSubmit={async (values) => {
          const { id, existing } = await addBook(db, values, new Date());
          const added = existing ? null : await getBook(db, id);
          if (added) void ensureCover(db, added);
          router.replace({ pathname: '/livre/[id]', params: { id } });
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  stage: { height: 380, alignItems: 'center', justifyContent: 'center' },
});
