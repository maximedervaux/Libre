import { StyleSheet, View } from 'react-native';
import { colors, space } from '../shared/theme';
import { Body, Label, Muted } from '../shared/ui/Text';
import { type Achievement, REWARD_NAMES } from './catalog';

type Props = {
  achievement: Achievement;
  unlocked: boolean;
  /** Also names what an unlocked achievement gave. */
  withReward?: boolean;
};

/** Name and line once unlocked, name and condition in grey before. */
export function AchievementItem({ achievement, unlocked, withReward = false }: Props) {
  const { name, condition, line, reward } = achievement;
  if (!unlocked) {
    return (
      <View accessible accessibilityLabel={`${name}, verrouillé. ${condition}.`} style={styles.item}>
        <Body style={[styles.name, styles.locked]}>{name}</Body>
        <Muted>{condition}</Muted>
      </View>
    );
  }
  const given = withReward ? ` Récompense : ${REWARD_NAMES[reward.id]}.` : '';
  return (
    <View accessible accessibilityLabel={`${name}, débloqué. ${line}${given}`} style={styles.item}>
      <Body style={styles.name}>{name}</Body>
      <Body>{line}</Body>
      {withReward && <Label style={styles.reward}>{REWARD_NAMES[reward.id]}</Label>}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { gap: 2, borderTopWidth: 1, borderTopColor: colors.rule, paddingTop: space.s },
  name: { fontWeight: 'bold' },
  locked: { color: colors.muted },
  reward: { marginTop: space.s / 2 },
});
