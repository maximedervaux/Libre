import { StyleSheet, View } from 'react-native';
import { colors, space } from '../shared/theme';
import { Body, Muted, Title } from '../shared/ui/Text';
import { ACHIEVEMENTS, type AchievementId } from './catalog';

/** The nine achievements: name and line once unlocked, name and condition in grey before. */
export function AchievementList({ unlocked }: { unlocked: Set<AchievementId> }) {
  return (
    <View style={styles.list}>
      <Title>{`${unlocked.size} sur ${ACHIEVEMENTS.length}`}</Title>
      {ACHIEVEMENTS.map(({ id, name, condition, line }) =>
        unlocked.has(id) ? (
          <View key={id} accessible accessibilityLabel={`${name}, débloqué. ${line}`} style={styles.item}>
            <Body style={styles.name}>{name}</Body>
            <Body>{line}</Body>
          </View>
        ) : (
          <View
            key={id}
            accessible
            accessibilityLabel={`${name}, verrouillé. ${condition}.`}
            style={styles.item}
          >
            <Body style={[styles.name, styles.locked]}>{name}</Body>
            <Muted>{condition}</Muted>
          </View>
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.m },
  item: { gap: 2, borderTopWidth: 1, borderTopColor: colors.rule, paddingTop: space.s },
  name: { fontWeight: 'bold' },
  locked: { color: colors.muted },
});
