import { StyleSheet, View } from 'react-native';
import { colors, space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Sheet } from '../shared/ui/Sheet';
import { Body, Label, Title } from '../shared/ui/Text';
import { type Achievement, REWARD_NAMES, type Reward } from './catalog';

type Props = {
  /** Kept while the sheet slides away. */
  achievements: Achievement[];
  visible: boolean;
  /** « Essayer », with the reward of the first one. The caller marks them all celebrated. */
  onTry: (reward: Reward) => void;
  /** « Plus tard », or Android's back button. Marks them celebrated too. */
  onLater: () => void;
};

/** Celebrates every achievement unlocked since the last one shown, in one sheet. */
export function AchievementSheet({ achievements, visible, onTry, onLater }: Props) {
  const [first] = achievements;
  const several = achievements.length > 1;
  return (
    <Sheet
      visible={visible && first !== undefined}
      onClose={onLater}
      actions={
        <>
          <Button label="Essayer" tone="filled" onPress={() => first && onTry(first.reward)} />
          <Button label="Plus tard" onPress={onLater} />
        </>
      }
    >
      {/* Muted is too pale on a colour: the label is ink. */}
      <Label accessibilityRole="header" style={styles.ink}>
        {several ? `${achievements.length} succès débloqués` : 'Succès débloqué'}
      </Label>
      {achievements.map(({ id, name, line, reward }) => (
        <View key={id} style={styles.item}>
          <Title accessibilityRole="header">{name}</Title>
          <Body>{line}</Body>
          <Label style={styles.ink}>{`Récompense : ${REWARD_NAMES[reward.id]}`}</Label>
        </View>
      ))}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  item: { gap: space.s },
  ink: { color: colors.ink },
});
