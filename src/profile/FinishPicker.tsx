import { router } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';
import { ACHIEVEMENTS, REWARD_NAMES } from '../achievements/catalog';
import { type Finish, type FinishPart, finishOptions } from '../book3d/finish';
import { useFinish } from '../book3d/FinishProvider';
import type { Book } from '../books/books';
import { space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Pill } from '../shared/ui/Pill';
import { Label, Muted } from '../shared/ui/Text';
import { FinishPreview } from './FinishPreview';

const BOOK_HEIGHT = 240;

/** « Ruban bleu nuit » is « Bleu nuit » among the ribbons. */
function shortName(id: keyof typeof REWARD_NAMES): string {
  const name = REWARD_NAMES[id].replace(/^\S+ /, '');
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** The finish of every 3D book, on a preview: the book being read, or a « Libre » of its own. */
export function FinishPicker({ book }: { book: Book | null }) {
  const { finish, unlocked, choose } = useFinish();
  const edges = finishOptions('edge').filter(({ achievement }) => unlocked.has(achievement));
  const ribbons = finishOptions('ribbon').filter(({ achievement }) => unlocked.has(achievement));
  const locked = ACHIEVEMENTS.length - edges.length - ribbons.length;

  function pick<P extends FinishPart>(part: P, id: Finish[P]) {
    choose(part, id).catch(() => Alert.alert('Cette finition n’a pas pu être enregistrée.'));
  }

  return (
    <View style={styles.picker}>
      <FinishPreview book={book} height={BOOK_HEIGHT} />
      <Label accessibilityRole="header">Tranche</Label>
      <View style={styles.row}>
        <Pill label="Papier" selected={finish.edge === 'paper'} onPress={() => pick('edge', 'paper')} />
        {edges.map(({ id }) => (
          <Pill key={id} label={shortName(id)} selected={finish.edge === id} onPress={() => pick('edge', id)} />
        ))}
      </View>
      <Label accessibilityRole="header">Ruban</Label>
      <View style={styles.row}>
        <Pill label="Aucun" selected={finish.ribbon === 'none'} onPress={() => pick('ribbon', 'none')} />
        {ribbons.map(({ id }) => (
          <Pill key={id} label={shortName(id)} selected={finish.ribbon === id} onPress={() => pick('ribbon', id)} />
        ))}
      </View>
      {locked > 0 && (
        <>
          <Muted>{`${locked} ${locked > 1 ? 'autres finitions' : 'autre finition'} à débloquer.`}</Muted>
          <Button label="Voir les succès" onPress={() => router.navigate('/succes')} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  picker: { gap: space.s },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.s },
});
