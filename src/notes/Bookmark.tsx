import { Pressable, StyleSheet, View } from 'react-native';
import { colors, space } from '../shared/theme';
import { Card } from '../shared/ui/Card';
import { Icon } from '../shared/ui/Icon';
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

/** Only shows the place: the notes are changed in their list. */
export function BookmarkCard({ note }: { note: Note }) {
  return (
    <Card tone="butter">
      {/* Muted is too pale on a colour: the label is ink, like the rest. */}
      <Label style={styles.label}>Repère</Label>
      <Bookmark note={note} />
    </Card>
  );
}

type ResumeProps = { note: Note; disabled: boolean; onPress: () => void };

/** The main action of a book already begun: the place, and one press to read on from it. */
export function ResumeCard({ note, disabled, onPress }: ResumeProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Lance le minuteur"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <Card tone="butter">
        <View style={styles.resume}>
          <View style={styles.place}>
            <Label style={styles.label}>Reprendre</Label>
            <Bookmark note={note} />
          </View>
          <View style={styles.play}>
            <Icon name="play" color={colors.paper} size={22} />
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bookmark: { gap: space.s },
  label: { color: colors.ink },
  pressed: { opacity: 0.6 },
  resume: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  place: { flex: 1, gap: space.s },
  // Drawn like the round buttons: the whole card is the button.
  play: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
  },
});
