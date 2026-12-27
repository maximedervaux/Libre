import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Section } from '../shared/ui/Section';
import { SectionLink } from '../shared/ui/SectionLink';
import { NoteRow } from './NoteRow';
import type { Note } from './notes';

const SHOWN = 2;

/** Notes are a bonus: with none, only the button shows. `notes` come newest first. */
export function NoteList({ bookId, notes }: { bookId: string; notes: Note[] }) {
  const add = (
    <Button
      label="Ajouter une note"
      tone="outlined"
      onPress={() => router.navigate({ pathname: '/note', params: { bookId } })}
    />
  );
  if (notes.length === 0) return <View style={styles.alone}>{add}</View>;
  return (
    <Section
      title="Notes"
      action={
        notes.length > SHOWN ? (
          <SectionLink
            label="Tout voir"
            accessibilityLabel={`Tout voir, ${notes.length} notes`}
            onPress={() => router.navigate({ pathname: '/notes', params: { id: bookId } })}
          />
        ) : undefined
      }
    >
      {notes.slice(0, SHOWN).map((note) => <NoteRow key={note.id} note={note} />)}
      {add}
    </Section>
  );
}

const styles = StyleSheet.create({ alone: { marginTop: space.m } });
