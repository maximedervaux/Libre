import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from '../shared/theme';
import { Muted } from '../shared/ui/Text';
import type { Status } from './books';

const STATUSES: { label: string; status: Status }[] = [
  { label: 'À lire', status: 'toRead' },
  { label: 'En cours', status: 'reading' },
  { label: 'Terminé', status: 'finished' },
];

type Props = { value: Status; onChange: (status: Status) => void };

/** One row of three segments: the state of the book. */
export function StatusPicker({ value, onChange }: Props) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="État" style={styles.row}>
      {STATUSES.map(({ label, status }) => {
        const selected = status === value;
        return (
          <Pressable
            key={status}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(status)}
            style={[styles.segment, selected && styles.selected]}
          >
            <Muted style={[styles.label, { color: selected ? colors.paper : colors.ink }]}>
              {label}
            </Muted>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    padding: 4,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.rule,
    borderRadius: 26,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 4,
    justifyContent: 'center',
    borderRadius: 22,
  },
  selected: { backgroundColor: colors.ink },
  label: { textAlign: 'center' },
});
