import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Alert, StyleSheet, View } from 'react-native';
import { space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Cover } from '../shared/ui/Cover';
import { type Book, getBook, isbnOf } from './books';
import { isPhoto } from './coverFiles';
import { ensureCover } from './covers';
import { removePhoto } from './photos';

/** In « Modifier »: the cover, to photograph again, or to give back to the sources. */
export function CoverActions({ book, onChanged }: { book: Book; onChanged: () => void }) {
  const db = useSQLiteContext();

  async function revert() {
    try {
      await removePhoto(db, book.id);
      onChanged();
      const fresh = await getBook(db, book.id);
      if (fresh && (await ensureCover(db, fresh))) onChanged();
    } catch {
      Alert.alert('La couverture n’a pas pu être changée.');
    }
  }

  function confirmRevert() {
    Alert.alert('Revenir à la couverture trouvée ?', 'La photo sera supprimée.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Revenir', style: 'destructive', onPress: () => void revert() },
    ]);
  }

  return (
    <View style={styles.row}>
      <Cover name={book.cover} title={book.title} width={72} />
      <View style={styles.buttons}>
        <Button
          label="Changer la couverture"
          icon="camera"
          onPress={() =>
            router.push({ pathname: '/couverture', params: { id: book.id, titre: book.title } })
          }
        />
        {isPhoto(book.cover) && isbnOf(book.id) !== null && (
          <Button label="Revenir à la couverture trouvée" onPress={confirmRevert} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.m, alignItems: 'center' },
  buttons: { flex: 1, gap: space.s },
});
