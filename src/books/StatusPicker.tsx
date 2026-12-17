import { StyleSheet, View } from 'react-native';
import { space } from '../shared/theme';
import { Pill } from '../shared/ui/Pill';
import { Label } from '../shared/ui/Text';
import type { Status } from './books';

const STATUSES: { label: string; status: Status }[] = [
  { label: 'À lire', status: 'toRead' },
  { label: 'En cours', status: 'reading' },
  { label: 'Terminé', status: 'finished' },
];

type Props = { value: Status; onChange: (status: Status) => void };

export function StatusPicker({ value, onChange }: Props) {
  return (
    <View style={styles.picker}>
      <Label>État</Label>
      <View style={styles.pills}>
        {STATUSES.map(({ label, status }) => (
          <Pill
            key={status}
            label={label}
            selected={status === value}
            onPress={() => onChange(status)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  picker: { gap: space.s },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
});
