import { StyleSheet, View } from 'react-native';
import { space } from '../shared/theme';
import { Title } from '../shared/ui/Text';
import { AchievementItem } from './AchievementItem';
import { ACHIEVEMENTS, type AchievementId } from './catalog';

/** The nine achievements, with the reward of those unlocked. */
export function AchievementList({ unlocked }: { unlocked: Set<AchievementId> }) {
  return (
    <View style={styles.list}>
      <Title>{`${unlocked.size} sur ${ACHIEVEMENTS.length}`}</Title>
      {ACHIEVEMENTS.map((achievement) => (
        <AchievementItem
          key={achievement.id}
          achievement={achievement}
          unlocked={unlocked.has(achievement.id)}
          withReward
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.m },
});
