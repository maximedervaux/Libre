import { File, Paths } from 'expo-file-system';
import { Stack } from 'expo-router';
import { shareAsync } from 'expo-sharing';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert } from 'react-native';
import { type Backup, createBackup } from '../backup/createBackup';
import { parseBackup } from '../backup/parseBackup';
import { replaceMessage } from '../backup/replaceMessage';
import { restoreBackup } from '../backup/restoreBackup';
import { listBooks } from '../books/books';
import { reloadCovers } from '../books/covers';
import { toLocalDate } from '../shared/dates';
import { Button } from '../shared/ui/Button';
import { Screen } from '../shared/ui/Screen';
import { Muted } from '../shared/ui/Text';
import { useLeaveGuard } from '../shared/useLeaveGuard';
import { useOnce } from '../shared/useOnce';
import { getTimer } from '../timer/timer';
import { useTimer } from '../timer/TimerProvider';

/** Far above any real backup: a video picked by mistake must not fill the memory. */
const MAX_BYTES = 50_000_000;

/** Empty, which is not a valid backup, when the file cannot be read. */
async function readText(file: File): Promise<string> {
  try {
    return file.size > MAX_BYTES ? '' : await file.text();
  } catch {
    return '';
  }
}

function confirmReplacement(current: number, incoming: number): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert('Remplacer toutes vos données ?', replaceMessage(current, incoming), [
      { text: 'Annuler', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Remplacer', style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}

export default function BackupPage() {
  const db = useSQLiteContext();
  const { reload: reloadTimer } = useTimer();
  const { busy, once } = useOnce(true);
  const [replacing, setReplacing] = useState(false);
  useLeaveGuard(false, replacing);

  async function exportAll() {
    const now = new Date();
    const file = new File(Paths.cache, `libre-${toLocalDate(now)}.json`);
    await file.write(JSON.stringify(await createBackup(db, now))); // replaces the one of the same day
    await shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' });
  }

  async function isTimerSet() {
    const timer = await getTimer(db);
    if (timer) Alert.alert('Terminez d’abord la lecture en cours.');
    return timer !== null;
  }

  async function importAll() {
    if (await isTimerSet()) return;
    const picked = await File.pickFileAsync();
    if (picked.canceled) return;
    let backup: Backup;
    try {
      backup = parseBackup(await readText(picked.result));
    } catch (reason) {
      Alert.alert(reason instanceof Error ? reason.message : String(reason));
      return;
    }
    const current = (await listBooks(db)).length;
    if (!(await confirmReplacement(current, backup.books.length))) return;
    setReplacing(true);
    try {
      if (await isTimerSet()) return;
      await restoreBackup(db, backup);
    } finally {
      setReplacing(false);
    }
    void reloadCovers(db);
    await reloadTimer();
    Alert.alert('Sauvegarde importée.');
  }

  return (
    <Screen scroll belowHeader>
      <Stack.Screen options={{ title: 'Sauvegarde' }} />
      <Button
        label="Exporter mes données"
        disabled={busy}
        onPress={() =>
          void once(exportAll, () => Alert.alert('Vos données n’ont pas pu être exportées.'))
        }
      />
      <Muted>Les couvertures ne sont pas dans le fichier.</Muted>
      <Button
        label="Importer une sauvegarde"
        disabled={busy}
        onPress={() =>
          void once(importAll, () =>
            Alert.alert('L’import a échoué.', 'Vos données n’ont pas changé.'),
          )
        }
      />
    </Screen>
  );
}
