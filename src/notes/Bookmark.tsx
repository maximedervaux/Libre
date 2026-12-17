import { StyleSheet, View } from 'react-native';
import { space } from '../shared/theme';
import { Body, Title } from '../shared/ui/Text';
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

const styles = StyleSheet.create({
  bookmark: { gap: space.s },
});
