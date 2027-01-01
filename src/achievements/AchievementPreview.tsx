import { StyleSheet, View } from 'react-native';
import { accents, achievementColors, colors, progressColors, space } from '../shared/theme';
import { Icon } from '../shared/ui/Icon';
import { Body, Muted } from '../shared/ui/Text';
import { AchievementItem } from './AchievementItem';
import type { AchievementId } from './catalog';
import { previewAchievements } from './preview';

/** For the profile: how many and a bar, then the names of the last three unlocked or the first to unlock. Kept low. */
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
        <Body>{`${count} sur ${total}`}</Body>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${(count / total) * 100}%` }]} />
        </View>
      </View>
      {shown.length > 0 && (
        <View style={styles.names}>
          {shown.map(({ id, name }) => (
            <View key={id} accessible accessibilityLabel={`${name}, débloqué`} style={styles.name}>
              <Icon name="check" size={16} color={achievementColors.unlocked.text} />
              <Muted style={styles.nameText}>{name}</Muted>
            </View>
          ))}
        </View>
      )}
      {next && <AchievementItem achievement={next} unlocked={false} />}
    </View>
  );
}

const styles = StyleSheet.create({
  preview: { gap: 12 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  track: {
    flex: 1,
    height: 12,
    borderRadius: 6,
    backgroundColor: progressColors.track,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 6, backgroundColor: colors.levels[4] },
  names: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  name: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '100%',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
    backgroundColor: accents[achievementColors.unlocked.tone],
  },
  // A long name in a large font goes to the next line inside its label.
  nameText: { flexShrink: 1, color: achievementColors.unlocked.text },
});
