import { File } from 'expo-file-system';
import { Alert } from 'react-native';
import type { Backup } from './createBackup';
import { parseBackup } from './parseBackup';
import { replaceMessage } from './replaceMessage';

/** Far above any real backup: a video picked by mistake must not fill the memory. */
const MAX_BYTES = 60_000_000;

/** Null when the file is too big or cannot be read: it may still be a good backup. */
async function readText(file: File): Promise<string | null> {
  try {
    return file.size > MAX_BYTES ? null : await file.text();
  } catch {
    return null;
  }
}

/** The picked backup, or null when the reader cancels or the file is refused (the reader is told). */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync();
  if (picked.canceled) return null;
  const text = await readText(picked.result);
  if (text === null) {
    Alert.alert(
      'Ce fichier n’a pas pu être lu.',
      'Il est peut-être trop lourd pour ce téléphone. Gardez-le : vos données n’ont pas changé.',
    );
    return null;
  }
  try {
    return parseBackup(text);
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
