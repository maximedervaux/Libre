import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import { Book3D } from '../book3d/Book3D';
import { Halo } from '../book3d/Halo';
import { BookForm } from '../books/BookForm';
import { addBook, getBook } from '../books/books';
import { prefill } from '../books/bookValues';
import { ensureCover } from '../books/covers';
import { normalizeIsbn } from '../books/isbn';
import { findCover, lookupBook } from '../books/lookup';
import type { Lookup } from '../books/openLibrary';
import { Screen } from '../shared/ui/Screen';
import { Muted } from '../shared/ui/Text';

const MESSAGES = {
  searching: 'Recherche du livre…',
  found: '',
  notFound: 'Livre introuvable. Saisissez-le à la main.',
  unavailable: 'La recherche ne répond pas. Saisissez le livre à la main.',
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
  const [foundCover, setFoundCover] = useState<string | null>(null);
  /** Another ISBN was in the field when the answer came: it is about another book. */
  const [corrected, setCorrected] = useState(false);

  useEffect(() => {
    if (isbn === null) return;
    let active = true;
    void lookupBook(isbn).then((result) => {
      if (active) setLookup(result);
    });
    void findCover(isbn).then((url) => {
      if (active) setFoundCover(url);
    });
    return () => {
      active = false;
    };
  }, [isbn]);

  const initial = prefill(isbn ?? '', corrected ? null : lookup);
  const message = isbn === null || corrected ? '' : MESSAGES[lookup?.status ?? 'searching'];
  const cover = corrected ? null : foundCover;

  // The live region below is for Android only.
  useEffect(() => {
    if (Platform.OS === 'ios' && message !== '') AccessibilityInfo.announceForAccessibility(message);
  }, [message]);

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
          {/* Always as high as the tallest message: the form must not jump under the finger. */}
          <View>
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={styles.hidden}
            >
              <Muted style={styles.reserved}>{MESSAGES.notFound}</Muted>
              <Muted style={styles.reserved}>{MESSAGES.unavailable}</Muted>
            </View>
            <Muted
              accessible={message !== ''}
              accessibilityLiveRegion="polite"
              style={[styles.message, StyleSheet.absoluteFill]}
            >
              {message}
            </Muted>
          </View>
        </>
      )}
      <BookForm
        initial={initial}
        isbnEditable
        onIsbnEdit={(typed) => {
          // An answer already shown stays.
          if (lookup === null || corrected) setCorrected(normalizeIsbn(typed) !== isbn);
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
  message: { textAlign: 'center' },
  // Side by side, each as wide as the screen: the row is as high as the taller one.
  hidden: { opacity: 0, flexDirection: 'row' },
  reserved: { width: '100%', textAlign: 'center' },
});
