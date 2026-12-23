import { Alert, Platform } from 'react-native';

export type Destination = 'phone' | 'app';

/**
 * Where the backup goes, null when the reader gives up. Asked on Android only: its share sheet may
 * have no app that keeps a file. On iPhone, the share sheet has « Enregistrer dans Fichiers ».
 */
export function chooseDestination(): Promise<Destination | null> {
  if (Platform.OS !== 'android') return Promise.resolve('app');
  return new Promise((resolve) => {
    Alert.alert(
      'Où mettre votre sauvegarde ?',
      'Dans un dossier du téléphone, ou dans une autre app (Drive, mail…). Le fichier est le même.',
      [
        { text: 'Annuler', style: 'cancel', onPress: () => resolve(null) },
        { text: 'Autre app', onPress: () => resolve('app') },
        { text: 'Téléphone', onPress: () => resolve('phone') },
      ],
      { cancelable: true, onDismiss: () => resolve(null) },
    );
  });
}
