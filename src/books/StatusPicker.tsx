import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { colors } from '../shared/theme';
import { Muted } from '../shared/ui/Text';
import { useTypeface } from '../shared/useTypeface';
import type { Status } from './books';
import { GAP, PADDING, statusRows } from './statusRows';

const STATUSES: { label: string; status: Status }[] = [
  { label: 'À lire', status: 'toRead' },
  { label: 'En cours', status: 'reading' },
  { label: 'Terminé', status: 'finished' },
  { label: 'Abandonné', status: 'abandoned' },
];

type Props = { value: Status; onChange: (status: Status) => void };

/** The state of the book: four segments, on one row, or more when a word would be cut. */
export function StatusPicker({ value, onChange }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const count = statusRows(width, fontScale, useTypeface());
  const perRow = STATUSES.length / count;
  const rows = Array.from({ length: count }, (_, row) =>
    STATUSES.slice(row * perRow, (row + 1) * perRow),
  );
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="État" style={styles.frame}>
      {rows.map((row, index) => (
        <View key={index} style={styles.row}>
          {row.map(({ label, status }) => {
            const selected = status === value;
            return (
              <Pressable
                key={status}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => onChange(status)}
                style={count === 1 ? styles.word : styles.equal}
              >
                {/* The key makes a new view: Android draws a square when a background comes to one
                    already there. Not on the button, which would lose the focus of a screen reader. */}
                <View key={String(selected)} style={[styles.fill, selected && styles.selected]}>
                  <Muted style={[styles.label, { color: selected ? colors.paper : colors.ink }]}>
                    {label}
                  </Muted>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    padding: 4,
    gap: GAP,
    borderWidth: 1,
    borderColor: colors.rule,
    borderRadius: 26,
  },
  row: { flexDirection: 'row', gap: GAP },
  // On one row each segment starts from the width of its word and shares what is left.
  word: { flexGrow: 1, flexBasis: 'auto', minWidth: 44 },
  equal: { flex: 1 },
  fill: {
    flexGrow: 1,
    minHeight: 44,
    paddingHorizontal: PADDING,
    justifyContent: 'center',
    borderRadius: 22,
  },
  selected: { backgroundColor: colors.ink },
  label: { textAlign: 'center' },
});
