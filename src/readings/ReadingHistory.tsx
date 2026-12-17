import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { formatDate, formatMinutes } from '../shared/dates';
import { colors, space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Body, Muted } from '../shared/ui/Text';
import type { Reading } from './readings';

/** The next row slides under the finger: a double tap must not delete it too. */
const DOUBLE_TAP_MS = 600;
const LATEST = 10;

type Props = { readings: Reading[]; onDelete: (id: number) => void };

export function ReadingHistory({ readings, onDelete }: Props) {
  const locked = useRef(false);
  const [all, setAll] = useState(false);

  function remove(id: number) {
    if (locked.current) return;
    locked.current = true;
    setTimeout(() => {
      locked.current = false;
    }, DOUBLE_TAP_MS);
    onDelete(id);
  }

  if (readings.length === 0) return <Muted>Aucune lecture notée.</Muted>;
  const total = readings.reduce((sum, reading) => sum + reading.minutes, 0);
  return (
    <View>
      <Body>Total : {formatMinutes(total)}</Body>
      {(all ? readings : readings.slice(0, LATEST)).map(({ id, date, minutes }) => (
        <View key={id} style={styles.row}>
          <View style={styles.entry}>
            <Body>{formatMinutes(minutes)}</Body>
            <Muted>{formatDate(date)}</Muted>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Supprimer la lecture du ${formatDate(date)}, ${formatMinutes(minutes)}`}
            onPress={() => remove(id)}
            style={({ pressed }) => [styles.delete, pressed && styles.pressed]}
          >
            <Muted style={styles.danger}>Supprimer</Muted>
          </Pressable>
        </View>
      ))}
      {!all && readings.length > LATEST && (
        <View style={styles.more}>
          <Button label="Tout afficher" onPress={() => setAll(true)} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap', // with a large system font, the button goes under the date
    alignItems: 'center',
    gap: space.s,
    paddingVertical: space.s,
    borderBottomWidth: 1,
    borderBottomColor: colors.rule,
  },
  entry: { flexGrow: 1 },
  more: { marginTop: space.m },
  delete: { minHeight: 44, justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  danger: { color: colors.danger },
});
