import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { achievementColors, space } from '../shared/theme';
import { Card } from '../shared/ui/Card';
import { Icon } from '../shared/ui/Icon';
import { Body, Label, Muted } from '../shared/ui/Text';
import { type Achievement, REWARD_NAMES } from './catalog';

const BADGE = 28;
/** Beyond this font size, the badge goes above the text: beside it, long words would be cut. */
const LARGE_TEXT = 1.3;

type Props = {
  achievement: Achievement;
  unlocked: boolean;
  /** Also names what an unlocked achievement gave. */
  withReward?: boolean;
};

/** Unlocked: a coloured card, in ink, with a check. Before: an outline, in grey, with a padlock. */
export function AchievementItem({ achievement, unlocked, withReward = false }: Props) {
  const { name, condition, line, reward } = achievement;
  const stacked = useWindowDimensions().fontScale > LARGE_TEXT;
  const card = [styles.card, stacked && styles.stacked];
  const beside = !stacked && styles.beside;
  if (!unlocked) {
    return (
      <View accessible accessibilityLabel={`${name}, verrouillé. ${condition}.`}>
        <Card style={card}>
          <View style={styles.badge}>
            <Icon name="lock" size={18} color={achievementColors.locked.text} />
          </View>
          <View style={[styles.texts, beside]}>
            <Body style={styles.locked}>{name}</Body>
            <Muted style={styles.locked}>{condition}</Muted>
          </View>
        </Card>
      </View>
    );
  }
  const given = withReward ? ` Récompense : ${REWARD_NAMES[reward.id]}.` : '';
  return (
    <View accessible accessibilityLabel={`${name}, débloqué. ${line}${given}`}>
      <Card tone={achievementColors.unlocked.tone} grain={false} style={card}>
        <View style={[styles.badge, styles.won]}>
          <Icon name="check" size={18} color={achievementColors.unlocked.check} />
        </View>
        <View style={[styles.texts, beside]}>
          <Body style={[styles.unlocked, styles.name]}>{name}</Body>
          <Body style={styles.unlocked}>{line}</Body>
          {withReward && (
            <Label style={[styles.unlocked, styles.reward]}>{REWARD_NAMES[reward.id]}</Label>
          )}
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: 12 },
  stacked: { flexDirection: 'column' },
  badge: { width: BADGE, height: BADGE, alignItems: 'center', justifyContent: 'center' },
  won: { borderRadius: BADGE / 2, backgroundColor: achievementColors.unlocked.badge },
  // Takes the width left: long names go to the next line.
  beside: { flex: 1 },
  texts: { gap: 2 },
  name: { fontWeight: 'bold' },
  unlocked: { color: achievementColors.unlocked.text },
  locked: { color: achievementColors.locked.text },
  reward: { marginTop: space.s / 2 },
});
