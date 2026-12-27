import { router } from 'expo-router';
import { StyleSheet } from 'react-native';
import { formatDate } from '../shared/dates';
import { space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Card } from '../shared/ui/Card';
import { Body, Muted } from '../shared/ui/Text';

/** `last`: local day of the last backup, `null` if none is known. */
export function BackupReminder({ last, onLater }: { last: string | null; onLater: () => void }) {
  return (
    <Card style={styles.card}>
      <Body>Vos lectures n’existent que sur ce téléphone.</Body>
      {last && <Muted>Dernière sauvegarde : {formatDate(last)}.</Muted>}
      <Button label="Sauvegarder" tone="filled" onPress={() => router.navigate('/reglages')} />
      <Button label="Plus tard" onPress={onLater} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: space.m, gap: space.s },
});
