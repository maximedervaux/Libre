import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, space } from '../shared/theme';
import { Card } from '../shared/ui/Card';
import { Body, Label, Title } from '../shared/ui/Text';
import { formatPlace, type Note } from './notes';

/** Where the reader stopped. */
export function Bookmark({ note }: { note: Note }) {
  return (
    <View style={styles.bookmark}>
      <Title numberOfLines={3}>{formatPlace(note)}</Title>
      {note.text !== '' && <Body numberOfLines={3}>{note.text}</Body>}
    </View>
  );
}

/** On the book's page: a coloured card that opens the note. */
export function BookmarkCard({ note }: { note: Note }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Ouvre la note"
      onPress={() =>
        router.navigate({ pathname: '/note', params: { bookId: note.bookId, id: String(note.id) } })
      }
      style={({ pressed }) => pressed && styles.pressed}
    >
      <Card tone="butter">
        {/* Muted is too pale on a colour: the label is ink, like the rest. */}
        <Label style={styles.label}>Reprendre</Label>
        <Bookmark note={note} />
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bookmark: { gap: space.s },
  label: { color: colors.ink },
  pressed: { opacity: 0.6 },
});
