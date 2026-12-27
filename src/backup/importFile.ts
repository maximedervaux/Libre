import type { File } from 'expo-file-system';
import { Alert } from 'react-native';
import { replaceMessage } from './replaceMessage';

/** Far above any real backup: a video picked by mistake must not fill the memory. */
const MAX_BYTES = 50_000_000;

/** Empty, which is not a valid backup, when the file cannot be read. */
export async function readText(file: File): Promise<string> {
  try {
    return file.size > MAX_BYTES ? '' : await file.text();
  } catch {
    return '';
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
