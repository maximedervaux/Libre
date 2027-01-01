import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { achievementColors } from '../shared/theme';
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
};

/** Kept low, for a long list. Unlocked: a coloured card, in ink, with a check. Before: an outline, in grey, with a padlock. */
export function AchievementItem({ achievement, unlocked }: Props) {
  const { name, condition, line, reward } = achievement;
  const stacked = useWindowDimensions().fontScale > LARGE_TEXT;
  const card = [styles.card, stacked && styles.stacked];
  const beside = !stacked && styles.beside;
  const given = REWARD_NAMES[reward.id];
  if (!unlocked) {
    return (
      <View accessible accessibilityLabel={`${name}, verrouillé. ${condition}. Récompense : ${given}.`}>
        <Card style={card}>
          <View style={styles.badge}>
            <Icon name="lock" size={18} color={achievementColors.locked.text} />
          </View>
          <View style={beside}>
            <Body style={styles.locked}>{name}</Body>
            <Muted style={styles.locked}>{condition}</Muted>
            <Label style={styles.locked}>{given}</Label>
          </View>
        </Card>
      </View>
    );
  }
  return (
    <View accessible accessibilityLabel={`${name}, débloqué. ${line} Récompense : ${given}.`}>
      <Card tone={achievementColors.unlocked.tone} grain={false} style={card}>
        <View style={[styles.badge, styles.won]}>
          <Icon name="check" size={18} color={achievementColors.unlocked.check} />
        </View>
        <View style={beside}>
          <Body style={[styles.unlocked, styles.name]}>{name}</Body>
          <Muted style={styles.unlocked}>{line}</Muted>
          <Label style={styles.unlocked}>{given}</Label>
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: 12, paddingVertical: 10 },
  stacked: { flexDirection: 'column' },
  badge: { width: BADGE, height: BADGE, alignItems: 'center', justifyContent: 'center' },
  won: { borderRadius: BADGE / 2, backgroundColor: achievementColors.unlocked.badge },
  // Takes the width left: long names go to the next line.
  beside: { flex: 1 },
  name: { fontWeight: 'bold' },
  unlocked: { color: achievementColors.unlocked.text },
  locked: { color: achievementColors.locked.text },
});
