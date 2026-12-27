import { File } from 'expo-file-system';
import { Alert } from 'react-native';
import type { Backup } from './createBackup';
import { parseBackup } from './parseBackup';
import { replaceMessage } from './replaceMessage';

/** Far above any real backup: a video picked by mistake must not fill the memory. */
const MAX_BYTES = 60_000_000;

/** Empty, which is not a valid backup, when the file cannot be read. */
export async function readText(file: File): Promise<string> {
  try {
    return file.size > MAX_BYTES ? '' : await file.text();
  } catch {
    return '';
  }
}

/** The picked backup, or null when the reader cancels or the file is refused (the reader is told). */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync();
  if (picked.canceled) return null;
  try {
    return parseBackup(await readText(picked.result));
  } catch (reason) {
    Alert.alert(reason instanceof Error ? reason.message : String(reason));
    return null;
  }
}

export function confirmReplacement(current: number, incoming: number): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert('Remplacer toutes vos données ?', replaceMessage(current, incoming), [
      { text: 'Annuler', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Remplacer', style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}
