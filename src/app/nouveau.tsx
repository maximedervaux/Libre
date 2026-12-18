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
import { discardDraft, draftFile, isDraftName } from '../books/photoDraft';
import { savePhoto } from '../books/photos';
import { SearchMessage } from '../books/SearchMessage';
import type { Db } from '../shared/db';
import { Button } from '../shared/ui/Button';
import { Screen } from '../shared/ui/Screen';

/** The photo taken, otherwise a download: of the image already found, without searching again. */
async function addCover(db: Db, id: string, photo: string | null, found: string | null) {
  const saved = photo !== null && (await savePhoto(db, id, photo, new Date()).catch(() => false));
  const added = saved ? null : await getBook(db, id);
  if (added) void ensureCover(db, added, found ?? undefined);
}

export default function NewBook() {
  const params = useLocalSearchParams();
  const isbn = typeof params.isbn === 'string' ? normalizeIsbn(params.isbn) : null;
  // Given back by /couverture.
  const photo = isDraftName(params.photo) ? params.photo : null;
  // From « Ajouter à lire », for a manual entry: the title and author an AI proposed.
  const typed = {
    title: typeof params.titre === 'string' ? params.titre : '',
    author: typeof params.auteur === 'string' ? params.auteur : '',
  };
  return (
    <Screen scroll belowHeader>
      <Stack.Screen options={{ title: 'Nouveau livre' }} />
      {/* Another ISBN is another book: nothing of the previous one may stay. */}
      <NewBookForm key={isbn} isbn={isbn} photo={photo} typed={typed} />
    </Screen>
  );
}

type FormProps = { isbn: string | null; photo: string | null; typed: { title: string; author: string } };

function NewBookForm({ isbn, photo, typed }: FormProps) {
  const db = useSQLiteContext();
  // Kept from the first visit: coming back from /couverture brings other params.
  const [manual] = useState(typed);
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [foundCover, setFoundCover] = useState<string | null>(null);
  const [coverSearched, setCoverSearched] = useState(false);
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
      if (!active) return;
      setFoundCover((previous) => url ?? previous);
      setCoverSearched(true);
    });
    return () => {
      active = false;
    };
  }, [isbn, attempt]);

  // A newer photo, or leaving without saving the book, deletes the draft. Once saved, it is gone.
  useEffect(() => () => discardDraft(photo), [photo]);

  function retry() {
    setLookup(null);
    setCoverSearched(false);
    setAttempt((count) => count + 1);
  }

  const searched = prefill(isbn ?? '', corrected ? null : lookup);
  const initial = isbn === null ? { ...searched, ...manual } : searched;
  const found = corrected ? null : foundCover;
  const cover = photo !== null ? draftFile(photo).uri : found;
  const canPhotograph = found === null && (isbn === null || corrected || coverSearched);

  return (
    <>
      {(isbn !== null || photo !== null) && (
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
      )}
      {isbn !== null && (
        <SearchMessage status={corrected ? null : (lookup?.status ?? 'searching')} onRetry={retry} />
      )}
      {canPhotograph && (
        <View style={styles.photograph}>
          <Button
            label="Photographier la couverture"
            icon="camera"
            onPress={() =>
              router.push({
                pathname: '/couverture',
                params: { ...(isbn === null ? {} : { isbn }), titre: initial.title },
              })
            }
          />
        </View>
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
          // The image found belongs to the ISBN searched, which may not be the one saved.
          if (!existing) await addCover(db, id, photo, id === isbn ? found : null);
          router.replace({ pathname: '/livre/[id]', params: { id } });
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  stage: { height: 380, alignItems: 'center', justifyContent: 'center' },
  photograph: { alignSelf: 'center' },
});
