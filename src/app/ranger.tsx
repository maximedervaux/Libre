import { router, Stack, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { type Book, getBook } from '../books/books';
import { listRanking, saveRanking, type Scope } from '../ranking/ranking';
import { RankingList } from '../ranking/RankingList';
import { suggestPosition } from '../ranking/suggestPosition';
import type { Db } from '../shared/db';
import { leave } from '../shared/leave';
import { space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Empty } from '../shared/ui/Empty';
import { Screen } from '../shared/ui/Screen';
import { Label, Title } from '../shared/ui/Text';
import { useOnce } from '../shared/useOnce';
import { useQuery } from '../shared/useQuery';

const OVERALL: Scope = { kind: 'overall' };
/** The second tap of a double tap must not validate the next step, not even seen yet. */
const DOUBLE_TAP_MS = 400;

type Placement = { book: Book; scope: Scope; books: Book[] };

/** The ranking with the book in it: where it already is, else where it is suggested. */
async function loadStep(
  db: Db, id: string, step: string,
): Promise<Placement | { problem: string }> {
  const book = await getBook(db, id);
  if (!book) return { problem: 'Ce livre n’existe plus.' };
  if (book.status !== 'finished') return { problem: 'Seuls les livres terminés se classent.' };
  const overall = await listRanking(db, OVERALL);
  if (step === 'general') {
    return { book, scope: OVERALL, books: book.overallRank === null ? [...overall, book] : overall };
  }
  if (step !== 'genre') return { problem: 'Cette étape n’existe pas.' };
  if (book.genre === null) return { problem: 'Ce livre n’a pas de genre.' };
  const scope: Scope = { kind: 'genre', genre: book.genre };
  const ranked = await listRanking(db, scope);
  if (book.genreRank !== null) return { book, scope, books: ranked };
  const ids = (books: Book[]) => books.map((other) => other.id);
  return { book, scope, books: ranked.toSpliced(suggestPosition(ids(overall), ids(ranked), id), 0, book) };
}

export default function PlaceBook() {
  const params = useLocalSearchParams();
  const id = typeof params.id === 'string' ? params.id : '';
  const step = typeof params.etape === 'string' ? params.etape : '';
  const { data } = useQuery(useCallback((db: Db) => loadStep(db, id, step), [id, step]));
  return (
    <Screen belowHeader>
      <Stack.Screen options={{ title: 'Classement' }} />
      {data && 'problem' in data && (
        <>
          <Empty>{data.problem}</Empty>
          <Button label="Retour" onPress={leave} />
        </>
      )}
      {data && 'book' in data && (
        <PlaceForm key={`${data.book.id} ${data.scope.kind}`} {...data} />
      )}
    </Screen>
  );
}

function PlaceForm({ book, scope, books }: Placement) {
  const db = useSQLiteContext();
  const [ids, setIds] = useState(() => books.map((other) => other.id));
  /** A row is dragged or settling: `ids` is not yet the order on screen. */
  const [moving, setMoving] = useState(false);
  const [openedAt] = useState(() => performance.now());
  const { busy, once } = useOnce();
  // Going back while saving would show the ranking tab without this change.
  const [leaving, setLeaving] = useState(false);
  const allowLeaving = usePreventRemove(busy && !leaving, () => {});

  function next(write: () => Promise<void>) {
    if (performance.now() - openedAt < DOUBLE_TAP_MS) return;
    void once(
      async () => {
        await write();
        if (scope.kind === 'overall' && book.genre !== null) router.setParams({ etape: 'genre' });
        else {
          setLeaving(true);
          allowLeaving();
          router.dismissTo({ pathname: '/livre/[id]', params: { id: book.id } });
        }
      },
      () => Alert.alert('Le classement n’a pas pu être enregistré.'),
    );
  }

  return (
    <>
      {/* One line each, whatever the system font: this screen does not scroll, only its list does. */}
      <Label numberOfLines={1} adjustsFontSizeToFit>
        {scope.kind === 'overall' ? 'Classement général' : `Classement ${scope.genre}`}
      </Label>
      <Title numberOfLines={1} adjustsFontSizeToFit>Où le placer ?</Title>
      <View style={styles.list}>
        <RankingList books={books} highlightedId={book.id} onReorder={setIds} onMoving={setMoving} />
      </View>
      <View style={styles.actions}>
        <Button label="Plus tard" disabled={busy || moving} onPress={() => next(() => Promise.resolve())} />
        <Button
          label="Valider"
          disabled={busy || moving}
          onPress={() => next(() => saveRanking(db, scope, ids, new Date()))}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: space.s },
});
