import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, useWindowDimensions, View } from 'react-native';
import { BookRow } from '../../books/BookRow';
import { rowHeight } from '../../books/rowHeight';
import {
  listRankableGenres, listRanking, listUnranked, removeFromRanking, saveRanking, type Scope,
} from '../../ranking/ranking';
import { RankingList } from '../../ranking/RankingList';
import type { Db } from '../../shared/db';
import { space } from '../../shared/theme';
import { Empty } from '../../shared/ui/Empty';
import { Pill } from '../../shared/ui/Pill';
import { Screen } from '../../shared/ui/Screen';
import { Label, Title } from '../../shared/ui/Text';
import { useQuery } from '../../shared/useQuery';
import { useTypeface } from '../../shared/useTypeface';

const OVERALL: Scope = { kind: 'overall' };

async function loadRanking(db: Db, wanted: Scope) {
  const genres = await listRankableGenres(db);
  // The genre may have lost its last finished book.
  const scope = wanted.kind === 'genre' && !genres.includes(wanted.genre) ? OVERALL : wanted;
  const [ranked, unranked] = await Promise.all([listRanking(db, scope), listUnranked(db, scope)]);
  return { genres, scope, ranked, unranked };
}

export default function Ranking() {
  const db = useSQLiteContext();
  const [wanted, setWanted] = useState(OVERALL);
  const { data, change } = useQuery(useCallback((from: Db) => loadRanking(from, wanted), [wanted]));
  const height = rowHeight(useTypeface(), useWindowDimensions().fontScale);
  const scope = data?.scope ?? OVERALL;

  const write = useCallback(
    (action: () => Promise<void>) =>
      change(action).catch(() => Alert.alert('Le classement n’a pas pu être enregistré.')),
    [change],
  );
  const reorder = useCallback(
    (ids: string[]) => void write(() => saveRanking(db, scope, ids, new Date())),
    [db, scope, write],
  );
  const remove = useCallback(
    (id: string) => void write(() => removeFromRanking(db, scope, id)),
    [db, scope, write],
  );
  const place = useCallback(
    (id: string) =>
      router.push({
        pathname: '/ranger',
        params: { id, etape: scope.kind === 'overall' ? 'general' : 'genre' },
      }),
    [scope],
  );

  if (!data) return <Screen>{null}</Screen>;
  return (
    <Screen>
      <RankingList
        // A list for each ranking: a move still ending must not apply to the next one.
        key={scope.kind === 'overall' ? '' : scope.genre}
        books={data.ranked}
        onReorder={reorder}
        onRemove={remove}
        header={
          <View style={styles.header}>
            <Title numberOfLines={1} adjustsFontSizeToFit>Classement</Title>
            {data.genres.length > 0 && (
              <View style={styles.scopes}>
                <Pill
                  label="Général"
                  selected={scope.kind === 'overall'}
                  onPress={() => setWanted(OVERALL)}
                />
                {data.genres.map((genre) => (
                  <Pill
                    key={genre}
                    label={genre}
                    selected={scope.kind === 'genre' && scope.genre === genre}
                    onPress={() => setWanted({ kind: 'genre', genre })}
                  />
                ))}
              </View>
            )}
          </View>
        }
        empty={<Empty>Aucun livre classé. Rien ne presse.</Empty>}
        footer={
          data.unranked.length === 0 ? undefined : (
            <View style={styles.footer}>
              <Label>À classer</Label>
              {data.unranked.map((book) => (
                <BookRow
                  key={book.id}
                  id={book.id}
                  title={book.title}
                  author={book.author}
                  cover={book.cover}
                  height={height}
                  onPress={place}
                />
              ))}
            </View>
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: space.m, paddingBottom: space.m },
  scopes: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  footer: { paddingTop: space.l },
});
