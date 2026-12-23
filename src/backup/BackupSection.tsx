import { File } from 'expo-file-system';
import { router } from 'expo-router';
import { shareAsync } from 'expo-sharing';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { markAllCelebrated } from '../achievements/celebrate';
import { listBooks } from '../books/books';
import { reloadCovers } from '../books/reloadCovers';
import { toLocalDate } from '../shared/dates';
import { useTabLock } from '../shared/tabLock';
import { space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Muted } from '../shared/ui/Text';
import { useLeaveGuard } from '../shared/useLeaveGuard';
import { useOnce } from '../shared/useOnce';
import { getTimer } from '../timer/timer';
import { useTimer } from '../timer/TimerProvider';
import { chooseDestination } from './chooseDestination';
import { type Backup, createBackup } from './createBackup';
import { saveToFolder, writeToCache } from './exportFile';
import { parseBackup } from './parseBackup';
import { replaceMessage } from './replaceMessage';
import { restoreBackup } from './restoreBackup';

/** Far above any real backup: a video picked by mistake must not fill the memory. */
const MAX_BYTES = 50_000_000;

const fileName = (now: Date) => `libre-${toLocalDate(now)}.json`;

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

/** `onImported` is called once the data has been replaced. */
export function BackupSection({ onImported }: { onImported: () => void }) {
  const db = useSQLiteContext();
  const { reload: reloadTimer } = useTimer();
  const { busy, once } = useOnce(true);
  const [replacing, setReplacing] = useState(false);
  useLeaveGuard(false, replacing);
  useTabLock(replacing);

  async function backupText(now: Date) {
    return JSON.stringify(await createBackup(db, now));
  }

  async function send() {
    const now = new Date();
    const file = await writeToCache(await backupText(now), fileName(now), now);
    await shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' });
  }

  async function saveOnPhone() {
    const now = new Date();
    const saved = await saveToFolder(() => backupText(now), fileName(now));
    if (saved) Alert.alert('Sauvegarde enregistrée.');
  }

  async function exportAll() {
    const destination = await chooseDestination();
    if (destination === 'phone') await saveOnPhone();
    if (destination === 'app') await send();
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
      // Before the tabs unlock, so the home screen never sees them. The data is already replaced:
      // a failure here only means one more sheet, not a failed import.
      await markAllCelebrated(db, new Date()).catch(() => undefined);
    } finally {
      setReplacing(false);
    }
    onImported();
    void reloadCovers(db);
    await reloadTimer();
    Alert.alert('Sauvegarde importée.');
  }

  return (
    <View style={styles.section}>
      <Button
        label="Exporter mes données"
        tone="filled"
        icon="share"
        disabled={busy}
        onPress={() =>
          void once(exportAll, () => Alert.alert('Vos données n’ont pas pu être exportées.'))
        }
      />
      <Muted>Les couvertures ne sont pas dans le fichier ; vos photos restent sur ce téléphone.</Muted>
      <Button
        label="Importer une sauvegarde"
        disabled={busy}
        onPress={() =>
          void once(importAll, () =>
            Alert.alert('L’import a échoué.', 'Vos données n’ont pas changé.'),
          )
        }
      />
      <Button
        label="Importer depuis une autre app"
        disabled={busy}
        onPress={() => router.navigate('/importer')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.m },
});
