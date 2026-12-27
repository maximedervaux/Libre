import { router, useNavigation } from 'expo-router';
import { shareAsync } from 'expo-sharing';
import { useSQLiteContext } from 'expo-sqlite';
import { Alert } from 'react-native';
import { markAllCelebrated } from '../achievements/celebrate';
import { listBooks } from '../books/books';
import { holdCovers, reloadCovers } from '../books/reloadCovers';
import { toLocalDate } from '../shared/dates';
import { SettingsRow } from '../shared/ui/SettingsRow';
import { useOnce } from '../shared/useOnce';
import { getTimer } from '../timer/timer';
import { useTimer } from '../timer/TimerProvider';
import { chooseDestination } from './chooseDestination';
import { addPhotos, writePhotos } from './backupPhotos';
import { createBackup } from './createBackup';
import { saveToFolder, writeToCache } from './exportFile';
import { confirmReplacement, pickBackup } from './importFile';
import { leftOut, notRestored } from './photoMessages';
import { markBackedUp } from './reminder';
import { restoreBackup } from './restoreBackup';

const fileName = (now: Date) => `libre-${toLocalDate(now)}.json`;

type Props = {
  /** True while an import replaces the data: the screen must not be left. */
  onReplacing: (replacing: boolean) => void;
  /** Once the data has been replaced. */
  onImported: () => void;
};

export function BackupSection({ onReplacing, onImported }: Props) {
  const db = useSQLiteContext();
  const navigation = useNavigation();
  const { reload: reloadTimer } = useTimer();
  const { busy, once } = useOnce(true);

  /** The backup is out: failing to note it must not turn it into an error. */
  async function noteBackup(now: Date) {
    await markBackedUp(db, now).catch(() => undefined);
  }

  async function backupText(now: Date) {
    const { backup, left } = await addPhotos(db, await createBackup(db, now));
    return { text: JSON.stringify(backup), left };
  }

  async function send() {
    const now = new Date();
    const { text, left } = await backupText(now);
    const file = await writeToCache(text, fileName(now), now);
    await shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' });
    await noteBackup(now);
    const message = leftOut(left);
    if (message) Alert.alert(message);
  }

  async function saveOnPhone() {
    const now = new Date();
    let left = 0;
    const saved = await saveToFolder(async () => {
      const read = await backupText(now);
      left = read.left;
      return read.text;
    }, fileName(now));
    if (!saved) return;
    await noteBackup(now);
    Alert.alert('Sauvegarde enregistrée.', leftOut(left) ?? undefined);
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
    const backup = await pickBackup();
    if (backup === null) return;
    const current = (await listBooks(db)).length;
    // Left while the file was read or the question asked: nothing would hold the reader during the
    // replacement.
    if (!navigation.isFocused()) return;
    if (!(await confirmReplacement(current, backup.books.length))) return;
    if (!navigation.isFocused()) return;
    onReplacing(true);
    let failed = 0;
    try {
      if (await isTimerSet()) return;
      await holdCovers(db);
      await restoreBackup(db, backup);
      // Before reloadCovers, which gives the photos to the books, and while nothing can be left.
      failed = await writePhotos(backup, new Date());
      // Before the reader can leave, so the home screen never sees them. The data is already replaced:
      // a failure here only means one more sheet, not a failed import.
      await markAllCelebrated(db, new Date()).catch(() => undefined);
      await noteBackup(new Date());
    } finally {
      onReplacing(false);
    }
    onImported();
    void reloadCovers(db);
    await reloadTimer();
    Alert.alert('Sauvegarde importée.', notRestored(failed) ?? undefined);
  }

  return (
    <>
      <SettingsRow
        label="Exporter mes données"
        hint="Livres, temps, notes et photos de couverture."
        disabled={busy}
        onPress={() =>
          void once(exportAll, () => Alert.alert('Vos données n’ont pas pu être exportées.'))
        }
      />
      <SettingsRow
        label="Importer une sauvegarde"
        hint="Remplace vos données actuelles."
        disabled={busy}
        onPress={() =>
          void once(importAll, () =>
            Alert.alert('L’import a échoué.', 'Vos données n’ont pas changé.'),
          )
        }
      />
      <SettingsRow
        label="Importer depuis une autre app"
        hint="Babelio, Goodreads ou StoryGraph."
        disabled={busy}
        onPress={() => router.navigate('/importer')}
      />
    </>
  );
}
