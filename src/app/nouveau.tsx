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
import { coverUrl, type Lookup, lookupIsbn } from '../books/openLibrary';
import { Screen } from '../shared/ui/Screen';
import { Muted } from '../shared/ui/Text';

const MESSAGES = {
  searching: 'Recherche du livre…',
  found: '',
  notFound: 'Livre introuvable sur Open Library. Saisissez-le à la main.',
  unavailable: 'Open Library ne répond pas. Saisissez le livre à la main.',
} as const;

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

  useEffect(() => {
    if (isbn === null) return;
    let active = true;
    void lookupIsbn(isbn).then((result) => {
      if (active) setLookup(result);
    });
    return () => {
      active = false;
    };
  }, [isbn]);

  const initial = prefill(isbn ?? '', lookup);
  const message = MESSAGES[lookup?.status ?? 'searching'];
  return (
    <>
      {isbn !== null && (
        <>
          <View style={styles.stage}>
            <Halo coverUri={coverUrl(isbn)} size={380} />
            <Book3D
              coverUri={coverUrl(isbn)}
              title={initial.title || 'Nouveau livre'}
              author={initial.author}
              height={240}
              entrance="scan"
            />
          </View>
          {/* Stays in place once empty, so that the form does not jump under the finger. */}
          <Muted
            accessible={message !== ''}
            accessibilityLiveRegion="polite"
            style={styles.message}
          >
            {message}
          </Muted>
        </>
      )}
      <BookForm
        initial={initial}
        isbnEditable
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
  message: { textAlign: 'center' },
});
