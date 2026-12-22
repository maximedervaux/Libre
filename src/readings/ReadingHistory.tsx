import { useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { formatDate, formatMinutes } from '../shared/dates';
import { colors, space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { IconButton } from '../shared/ui/IconButton';
import { Section } from '../shared/ui/Section';
import { Body, Muted, Title } from '../shared/ui/Text';
import type { Reading } from './readings';

/** The next row slides under the finger: a double tap must not delete it too. */
const DOUBLE_TAP_MS = 600;
const LATEST = 3;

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

  function confirmRemoval(id: number) {
    Alert.alert('Supprimer ce temps ?', undefined, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => remove(id) },
    ]);
  }

  const total = readings.reduce((sum, reading) => sum + reading.minutes, 0);
  return (
    <Section title="Temps de lecture">
      {readings.length === 0 && <Muted>Aucun temps.</Muted>}
      {readings.length > 0 && (
        <Title accessibilityLabel={`Total : ${formatMinutes(total)}`}>{formatMinutes(total)}</Title>
      )}
      {(all ? readings : readings.slice(0, LATEST)).map(({ id, date, minutes }) => (
        <View key={id} style={styles.row}>
          <View style={styles.entry}>
            <Body>{formatMinutes(minutes)}</Body>
            <Muted>{formatDate(date)}</Muted>
          </View>
          <IconButton
            icon="trash-2"
            label={`Supprimer ${formatMinutes(minutes)} du ${formatDate(date)}`}
            tone="bare"
            onPress={() => confirmRemoval(id)}
          />
        </View>
      ))}
      {!all && readings.length > LATEST && (
        <View style={styles.more}>
          <Button label="Tout afficher" onPress={() => setAll(true)} />
        </View>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    paddingVertical: space.s,
    borderBottomWidth: 1,
    borderBottomColor: colors.rule,
  },
  entry: { flex: 1 },
  more: { marginTop: space.s },
});
