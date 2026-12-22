import { Linking } from 'react-native';
import { Button } from './Button';

type Props = { canAskAgain: boolean; request: () => void };

/** For a refused camera: ask again while the phone allows it, then send to the settings. */
export function CameraAccessButton({ canAskAgain, request }: Props) {
  return canAskAgain ? (
    <Button label="Autoriser la caméra" onPress={request} />
  ) : (
    <Button label="Ouvrir les réglages" onPress={() => void Linking.openSettings()} />
  );
}
