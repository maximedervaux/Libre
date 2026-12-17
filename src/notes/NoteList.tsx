import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { colors, space } from '../shared/theme';
import { IconButton } from '../shared/ui/IconButton';
import { Section } from '../shared/ui/Section';
import { Body, Muted } from '../shared/ui/Text';
import { formatPlace, type Note } from './notes';

/** `navigate`, unlike `push`, opens the note once on a double tap. */
export function NoteList({ bookId, notes }: { bookId: string; notes: Note[] }) {
  return (
    <Section
      title="Notes"
      action={
        <IconButton
          icon="plus"
          label="Ajouter une note"
          tone="outlined"
          onPress={() => router.navigate({ pathname: '/note', params: { bookId } })}
        />
      }
    >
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
    </Section>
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
