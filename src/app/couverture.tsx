import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { Book3D } from '../book3d/Book3D';
import { Halo } from '../book3d/Halo';
import { CoverCamera } from '../books/CoverCamera';
import { normalizeIsbn } from '../books/isbn';
import { discardDraft, draftFile } from '../books/photoDraft';
import { savePhoto } from '../books/photos';
import { space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Screen } from '../shared/ui/Screen';
import { useLeaveGuard } from '../shared/useLeaveGuard';
import { useOnce } from '../shared/useOnce';

const STAGE = 380;

/**
 * `/couverture?id=` photographs the cover of a saved book. Without `id`, the photo is for the book
 * being added: it goes back to `/nouveau` as a draft, saved with the book.
 */
export default function CoverPhoto() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams();
  const id = typeof params.id === 'string' ? params.id : null;
  const isbn = typeof params.isbn === 'string' ? normalizeIsbn(params.isbn) : null;
  const title = typeof params.titre === 'string' && params.titre !== '' ? params.titre : 'votre livre';
  const [draft, setDraft] = useState<string | null>(null);
  const { busy, once } = useOnce();
  /** Set once the draft has a new owner: leaving must not delete it. */
  const handedOver = useRef(false);

  // Taking another photo, or leaving without « Utiliser », deletes the draft.
  useEffect(
    () => () => {
      if (!handedOver.current) discardDraft(draft);
    },
    [draft],
  );

  const leaveNow = useLeaveGuard(false, busy);

  function use(chosen: string) {
    handedOver.current = true;
    if (id === null) {
      const photo = { photo: chosen };
      router.dismissTo({ pathname: '/nouveau', params: isbn === null ? photo : { ...photo, isbn } });
      return;
    }
    void once(
      async () => {
        await savePhoto(db, id, chosen, new Date());
        leaveNow();
      },
      () => {
        handedOver.current = false;
        Alert.alert('La couverture n’a pas pu être enregistrée.');
      },
    );
  }

  return (
    <Screen belowHeader>
      <Stack.Screen options={{ title: 'Couverture' }} />
      {draft === null ? (
        <CoverCamera onDraft={setDraft} />
      ) : (
        <>
          <View style={styles.stage}>
            <Halo coverUri={draftFile(draft).uri} size={STAGE} />
            <Book3D coverUri={draftFile(draft).uri} title={title} author="" height={240} entrance="open" />
          </View>
          <View style={styles.actions}>
            <View style={styles.action}>
              <Button label="Reprendre" disabled={busy} onPress={() => setDraft(null)} />
            </View>
            <View style={styles.action}>
              <Button label="Utiliser" tone="filled" disabled={busy} onPress={() => use(draft)} />
            </View>
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, minHeight: STAGE, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: space.m, paddingBottom: space.s },
  action: { flex: 1 },
});
