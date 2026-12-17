import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Body, Muted } from '../shared/ui/Text';
import { formatPlace, type Note } from './notes';

/** `navigate`, unlike `push`, opens the note once on a double tap. */
export function NoteList({ bookId, notes }: { bookId: string; notes: Note[] }) {
  return (
    <View style={styles.list}>
      {notes.length === 0 && <Muted>Aucune note.</Muted>}
      {notes.map((note) => {
        const place = formatPlace(note);
        return (
          <Pressable
            key={note.id}
            accessibilityRole="button"
            accessibilityHint="Ouvre la note"
            onPress={() =>
              router.navigate({ pathname: '/note', params: { bookId, id: String(note.id) } })
            }
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            {place !== '' && <Muted numberOfLines={2}>{place}</Muted>}
            {note.text !== '' && <Body numberOfLines={3}>{note.text}</Body>}
          </Pressable>
        );
      })}
      <Button
        label="Ajouter une note"
        onPress={() => router.navigate({ pathname: '/note', params: { bookId } })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.s },
  row: {
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: space.s,
    borderBottomWidth: 1,
    borderBottomColor: colors.rule,
  },
  pressed: { opacity: 0.6 },
});
