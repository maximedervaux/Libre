import { Alert, StyleSheet, View } from 'react-native';
import { ACHIEVEMENTS, type AchievementId } from '../achievements/catalog';
import { type Finish, type FinishPart, finishOptions } from '../book3d/finish';
import { useFinish } from '../book3d/FinishProvider';
import type { Book } from '../books/books';
import { space } from '../shared/theme';
import { Pill } from '../shared/ui/Pill';
import { Label } from '../shared/ui/Text';
import { FinishPreview } from './FinishPreview';

const NAMES = {
  paper: 'Papier', marbled: 'Jaspée', blue: 'Bleue', black: 'Noire', gilded: 'Dorée',
  none: 'Aucun', red: 'Rouge', tricolor: 'Tricolore', midnight: 'Bleu nuit', sage: 'Sauge', gold: 'Or',
} as const;
const BOOK_HEIGHT = 240;

const nameOf = (achievement: AchievementId) =>
  ACHIEVEMENTS.find(({ id }) => id === achievement)?.name ?? '';

type Row<P extends FinishPart> = { id: Finish[P]; label: string; locked: boolean };

function rows(unlocked: Set<AchievementId>) {
  const row = <P extends FinishPart>(
    first: Finish[P], options: { id: Finish[P]; achievement: AchievementId }[],
  ): Row<P>[] => [
    { id: first, label: NAMES[first], locked: false },
    ...options.map(({ id, achievement }) => {
      const locked = !unlocked.has(achievement);
      // The pill's text is also what a screen reader says.
      const label = locked ? `${NAMES[id]}, à débloquer avec ${nameOf(achievement)}` : NAMES[id];
      return { id, label, locked };
    }),
  ];
  return {
    edge: row<'edge'>('paper', finishOptions('edge')),
    ribbon: row<'ribbon'>('none', finishOptions('ribbon')),
  };
}

/** The finish of every 3D book, on a preview: the book being read, or a « Libre » of its own. */
export function FinishPicker({ book }: { book: Book | null }) {
  const { finish, unlocked, choose } = useFinish();
  const { edge, ribbon } = rows(unlocked);

  function pick<P extends FinishPart>(part: P, id: Finish[P]) {
    choose(part, id).catch(() => Alert.alert('Cette finition n’a pas pu être enregistrée.'));
  }

  return (
    <View style={styles.picker}>
      <FinishPreview book={book} height={BOOK_HEIGHT} />
      <Label accessibilityRole="header">Tranche</Label>
      <View style={styles.row}>
        {edge.map(({ id, label, locked }) => (
          <Pill
            key={id}
            label={label}
            selected={finish.edge === id}
            disabled={locked}
            onPress={() => pick('edge', id)}
          />
        ))}
      </View>
      <Label accessibilityRole="header">Ruban</Label>
      <View style={styles.row}>
        {ribbon.map(({ id, label, locked }) => (
          <Pill
            key={id}
            label={label}
            selected={finish.ribbon === id}
            disabled={locked}
            onPress={() => pick('ribbon', id)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  picker: { gap: space.s },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.s },
});
