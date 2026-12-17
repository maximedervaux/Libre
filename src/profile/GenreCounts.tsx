import { StyleSheet, View } from 'react-native';
import { space } from '../shared/theme';
import { Body } from '../shared/ui/Text';
import type { GenreCount } from './totals';

export function GenreCounts({ counts }: { counts: GenreCount[] }) {
  return (
    <View style={styles.genres}>
      {counts.map(({ genre, count }) => (
        <View key={genre ?? ''} accessible style={styles.row}>
          <Body style={styles.name}>{genre ?? 'Sans genre'}</Body>
          <Body>{count}</Body>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  genres: { gap: space.s },
  row: { flexDirection: 'row', gap: space.m },
  name: { flex: 1 },
});
