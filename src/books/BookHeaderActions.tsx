import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Alert, StyleSheet, View } from 'react-native';
import { space } from '../shared/theme';
import { IconButton } from '../shared/ui/IconButton';
import { useTimer } from '../timer/TimerProvider';
import { deleteBook, getBook } from './books';
import { deleteCover } from './coverFiles';

/** Top right of a book's page: edit it, or delete it after a confirmation. */
export function BookHeaderActions({ id }: { id: string }) {
  const db = useSQLiteContext();
  const { reload: reloadTimer } = useTimer();

  async function remove() {
    try {
      const latest = await getBook(db, id); // its cover may have arrived since the last read
      await deleteBook(db, id);
      deleteCover(latest?.cover ?? null);
      await reloadTimer(); // the timer goes with its book
      router.dismissTo('/bibliotheque');
    } catch {
      Alert.alert('Le livre n’a pas pu être supprimé.');
    }
  }

  function confirmRemoval() {
    Alert.alert(
      'Supprimer ce livre ?',
      'Ses lectures, ses notes, sa couverture et ses classements seront aussi supprimés.',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer', style: 'destructive', onPress: () => void remove() },
      ],
    );
  }

  return (
    <View style={styles.actions}>
      <IconButton
        icon="edit-2"
        label="Modifier"
        tone="outlined"
        onPress={() => router.navigate({ pathname: '/modifier', params: { id } })}
      />
      <IconButton icon="trash-2" label="Supprimer ce livre" tone="outlined" onPress={confirmRemoval} />
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: space.s },
});
