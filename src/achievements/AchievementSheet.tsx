import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Card } from '../shared/ui/Card';
import { Body, Label, Title } from '../shared/ui/Text';
import { type Achievement, REWARD_NAMES, type Reward } from './catalog';

type Props = {
  /** Kept while the sheet slides away, so that it does not empty first. */
  achievements: Achievement[];
  visible: boolean;
  /** « Essayer », with the reward of the first one. The caller marks them all celebrated. */
  onTry: (reward: Reward) => void;
  /** « Plus tard », or Android's back button. Marks them celebrated too. */
  onLater: () => void;
};

/** Celebrates every achievement unlocked since the last one shown, in one sheet. */
export function AchievementSheet({ achievements, visible, onTry, onLater }: Props) {
  const reduced = useReducedMotion();
  const { bottom } = useSafeAreaInsets();
  const [first] = achievements;
  const several = achievements.length > 1;
  return (
    <Modal
      visible={visible && first !== undefined}
      transparent
      animationType={reduced ? 'fade' : 'slide'}
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onLater}
    >
      <View style={styles.backdrop} accessibilityViewIsModal>
        <Card tone="butter" style={[styles.sheet, { paddingBottom: bottom + space.m }]}>
          <ScrollView contentContainerStyle={styles.list}>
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
          </ScrollView>
          <View style={styles.actions}>
            <Button label="Essayer" tone="filled" onPress={() => first && onTry(first.reward)} />
            <Button label="Plus tard" onPress={onLater} />
          </View>
        </Card>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(31, 27, 22, 0.4)' },
  sheet: {
    maxHeight: '85%',
    gap: space.m,
    padding: space.l - space.s,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  list: { gap: space.m },
  item: { gap: space.s },
  ink: { color: colors.ink },
  actions: { gap: space.s },
});
