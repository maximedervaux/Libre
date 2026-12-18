import { router } from 'expo-router';
import { StyleSheet } from 'react-native';
import { space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Card } from '../shared/ui/Card';
import { Body } from '../shared/ui/Text';
import type { Suggestion } from './recommend';

/** One proposed book. Ink on butter: the screen's only colour. */
export function SuggestionCard({ suggestion }: { suggestion: Suggestion }) {
  const { title, author, why } = suggestion;
  return (
    <Card tone="butter">
      <Body accessibilityRole="header" style={styles.title}>{title}</Body>
      <Body>{author}</Body>
      <Body style={styles.why}>{why}</Body>
      {/* A manual entry, without ISBN: a new book is « À lire ». */}
      <Button
        label="Ajouter à lire"
        icon="plus"
        onPress={() => router.push({ pathname: '/nouveau', params: { titre: title, auteur: author } })}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 20, lineHeight: 27 },
  why: { fontStyle: 'italic', marginBottom: space.s },
});
