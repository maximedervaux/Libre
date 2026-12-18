import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { type AiError, aiMessage } from '../ai/providers';
import { canRecommend, recommend, type Suggestion } from '../ai/recommend';
import { SuggestionCard } from '../ai/SuggestionCard';
import type { Db } from '../shared/db';
import { colors, space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Screen } from '../shared/ui/Screen';
import { Body, Muted } from '../shared/ui/Text';
import { useOnce } from '../shared/useOnce';
import { useQuery } from '../shared/useQuery';

const loadCan = (db: Db) => canRecommend(db);

/** « Que lire ensuite ? » : five books proposed by the person's AI, on request only. */
export default function Recommendations() {
  const db = useSQLiteContext();
  const { data: can } = useQuery(loadCan);
  const { busy, once } = useOnce(true);
  // Everything proposed during this visit: « D'autres idées » asks for other books.
  const [proposed, setProposed] = useState<Suggestion[]>([]);
  const [shown, setShown] = useState<Suggestion[]>([]);
  const [error, setError] = useState<AiError | null>(null);
  const request = useRef<AbortController | null>(null);

  // Leaving the screen gives the request up: its answer would have nowhere to go.
  useEffect(() => () => request.current?.abort(), []);

  async function ask() {
    setError(null);
    setShown([]);
    const controller = new AbortController();
    request.current = controller;
    const result = await recommend(db, proposed, { signal: controller.signal });
    if (controller.signal.aborted) return;
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setShown(result.value);
    setProposed((before) => [...before, ...result.value]);
  }

  function start() {
    void once(ask, () => setError('unreadable'));
  }

  return (
    <Screen scroll belowHeader>
      <Stack.Screen options={{ title: 'Que lire ensuite ?' }} />
      <Body>Des idées de lecture choisies à partir de votre bibliothèque.</Body>
      {can === undefined ? null : !can.key ? (
        <Muted>Ajoutez une clé d’IA et choisissez un modèle dans le Profil.</Muted>
      ) : !can.books ? (
        <Muted>Ajoutez au moins trois livres pour recevoir des idées.</Muted>
      ) : busy ? (
        <View style={styles.loading} accessibilityLiveRegion="polite">
          <ActivityIndicator color={colors.ink} />
          <Body style={styles.loadingText}>L’IA lit votre bibliothèque…</Body>
        </View>
      ) : error !== null ? (
        <>
          <Body accessibilityRole="alert">{aiMessage(error)}</Body>
          <Button label="Réessayer" onPress={start} />
        </>
      ) : (
        <>
          {shown.map((suggestion) => (
            <SuggestionCard key={`${suggestion.title}|${suggestion.author}`} suggestion={suggestion} />
          ))}
          <Button
            label={proposed.length > 0 ? 'D’autres idées' : 'Me proposer des livres'}
            tone={proposed.length > 0 ? 'outlined' : 'filled'}
            onPress={start}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  loadingText: { flexShrink: 1 },
});
