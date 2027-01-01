import { StyleSheet, View } from 'react-native';
import { space } from '../shared/theme';
import { Title } from '../shared/ui/Text';
import { AchievementItem } from './AchievementItem';
import { ACHIEVEMENTS, type AchievementId } from './catalog';

/** Every achievement, with its reward. */
export function AchievementList({ unlocked }: { unlocked: Set<AchievementId> }) {
  return (
    <View style={styles.list}>
      <Title>{`${unlocked.size} sur ${ACHIEVEMENTS.length}`}</Title>
      {ACHIEVEMENTS.map((achievement) => (
        <AchievementItem
          key={achievement.id}
          achievement={achievement}
          unlocked={unlocked.has(achievement.id)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.s },
});
