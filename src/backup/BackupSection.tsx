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
import { confirmReplacement, readText } from './importFile';
import { parseBackup } from './parseBackup';
import { markBackedUp } from './reminder';
import { restoreBackup } from './restoreBackup';

const fileName = (now: Date) => `libre-${toLocalDate(now)}.json`;

/** `onImported` is called once the data has been replaced. */
export function BackupSection({ onImported }: { onImported: () => void }) {
  const db = useSQLiteContext();
  const { reload: reloadTimer } = useTimer();
  const { busy, once } = useOnce(true);
  const [replacing, setReplacing] = useState(false);
  useLeaveGuard(false, replacing);
  useTabLock(replacing);

  /** The backup is out: failing to note it must not turn it into an error. */
  async function noteBackup(now: Date) {
    await markBackedUp(db, now).catch(() => undefined);
  }

  async function backupText(now: Date) {
    return JSON.stringify(await createBackup(db, now));
  }

  async function send() {
    const now = new Date();
    const file = await writeToCache(await backupText(now), fileName(now), now);
    await shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' });
    await noteBackup(now);
  }

  async function saveOnPhone() {
    const now = new Date();
    const saved = await saveToFolder(() => backupText(now), fileName(now));
    if (!saved) return;
    await noteBackup(now);
    Alert.alert('Sauvegarde enregistrée.');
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
      await noteBackup(new Date());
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
