import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { colors, space } from '../shared/theme';
import { Body, Muted } from '../shared/ui/Text';
import { formatPlace, type Note } from './notes';

/** `navigate`, unlike `push`, opens the note once on a double tap. */
export function NoteRow({ note }: { note: Note }) {
  const place = formatPlace(note);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Ouvre la note"
      onPress={() =>
        router.navigate({ pathname: '/note', params: { bookId: note.bookId, id: String(note.id) } })
      }
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Body numberOfLines={3}>{note.text}</Body>
      {place !== '' && <Muted numberOfLines={2}>{place}</Muted>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: space.s,
    borderBottomWidth: 1,
    borderBottomColor: colors.rule,
  },
  pressed: { opacity: 0.6 },
});
