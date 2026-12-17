import { CameraView, PermissionStatus, useCameraPermissions } from 'expo-camera';
import { router, Stack, useNavigation } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { AppState, Linking, StyleSheet, View } from 'react-native';
import { getBook } from '../books/books';
import { createScanHandler } from '../books/scanHandler';
import { Button } from '../shared/ui/Button';
import { Screen } from '../shared/ui/Screen';
import { Body } from '../shared/ui/Text';

const EAN13 = { barcodeTypes: ['ean13' as const] };

export default function Scan() {
  const db = useSQLiteContext();
  const navigation = useNavigation();
  const [permission, requestPermission, readPermission] = useCameraPermissions();
  const [cameraFailed, setCameraFailed] = useState(false);
  /** ISBN scanned while the database could not be read. */
  const [unreadIsbn, setUnreadIsbn] = useState<string | null>(null);

  async function open(isbn: string) {
    try {
      const book = await getBook(db, isbn);
      if (!navigation.isFocused()) return; // left in the meantime
      if (book) router.replace({ pathname: '/livre/[id]', params: { id: isbn } });
      else router.replace({ pathname: '/nouveau', params: { isbn } });
    } catch {
      setUnreadIsbn(isbn);
    }
  }
  const [onCode] = useState(() => createScanHandler((isbn) => void open(isbn)));

  const undecided = permission === null || permission.status === PermissionStatus.UNDETERMINED;
  useEffect(() => {
    if (permission?.status === PermissionStatus.UNDETERMINED) void requestPermission();
  }, [permission?.status, requestPermission]);

  const refused = !undecided && !permission.granted;
  // The reader may come back from the settings.
  useEffect(() => {
    if (!refused) return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void readPermission();
    });
    return () => subscription.remove();
  }, [refused, readPermission]);

  const blocked = refused || cameraFailed || unreadIsbn !== null;

  return (
    <Screen scroll={blocked} belowHeader>
      <Stack.Screen options={{ title: 'Scanner un livre' }} />
      {unreadIsbn !== null ? (
        <>
          <Body accessibilityRole="alert">La bibliothèque n’a pas pu être lue.</Body>
          <Button label="Réessayer" onPress={() => void open(unreadIsbn)} />
        </>
      ) : blocked ? (
        <>
          <Body>La caméra n’est pas disponible. Vous pouvez saisir le livre à la main.</Body>
          {refused &&
            (permission.canAskAgain ? (
              <Button label="Autoriser la caméra" onPress={() => void requestPermission()} />
            ) : (
              <Button label="Ouvrir les réglages" onPress={() => void Linking.openSettings()} />
            ))}
        </>
      ) : (
        <View style={styles.frame}>
          {!undecided && (
            <CameraView
              style={styles.camera}
              barcodeScannerSettings={EAN13}
              onBarcodeScanned={({ data }) => onCode(data)}
              onMountError={() => setCameraFailed(true)}
            />
          )}
        </View>
      )}
      <Button
        label="Saisir à la main"
        onPress={() =>
          router.replace({
            pathname: '/nouveau',
            params: unreadIsbn === null ? {} : { isbn: unreadIsbn },
          })
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, borderRadius: 20, overflow: 'hidden' },
  camera: { flex: 1 },
});
