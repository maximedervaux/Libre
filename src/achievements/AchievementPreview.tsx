import { StyleSheet, View } from 'react-native';
import { accents, colors, space } from '../shared/theme';
import { Title } from '../shared/ui/Text';
import { AchievementItem } from './AchievementItem';
import type { AchievementId } from './catalog';
import { previewAchievements } from './preview';

/** For the profile: how many, a bar, and the last three unlocked or the first to unlock. */
export function AchievementPreview({ unlocked }: { unlocked: Set<AchievementId> }) {
  const { count, total, shown, next } = previewAchievements(unlocked);
  return (
    <View style={styles.preview}>
      {/* One element for a screen reader. No `text` in the value: Android would say it after the label. */}
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={`${count} succès sur ${total}`}
        accessibilityValue={{ min: 0, max: total, now: count }}
        style={styles.progress}
      >
        <Title>{`${count} sur ${total}`}</Title>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${(count / total) * 100}%` }]} />
        </View>
      </View>
      {shown.map((achievement) => (
        <AchievementItem key={achievement.id} achievement={achievement} unlocked />
      ))}
      {next && <AchievementItem achievement={next} unlocked={false} />}
    </View>
  );
}

const styles = StyleSheet.create({
  preview: { gap: space.m },
  progress: { gap: space.s },
  // Outlined: the peach alone is too close to the paper to show where the bar ends.
  track: {
    height: 12,
    borderWidth: 1,
    borderColor: colors.muted,
    borderRadius: 6,
    overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: accents.peach },
});
