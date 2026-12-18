import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import type { Db } from '../shared/db';
import { colors, space } from '../shared/theme';
import { Body } from '../shared/ui/Text';
import { Icon } from '../shared/ui/Icon';
import { useQuery } from '../shared/useQuery';
import { canRecommend } from './recommend';

const loadCan = (db: Db) => canRecommend(db);

/** On the Home screen, plain: only with a key and enough books to go on. */
export function NextReadCard() {
  const { data: can } = useQuery(loadCan);
  if (!can?.key || !can.books) return null;
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push('/recommandations')}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <Body style={styles.label}>Que lire ensuite ?</Body>
      <Icon name="chevron-right" color={colors.ink} size={18} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 44,
    padding: space.m,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    borderWidth: 1,
    borderColor: colors.rule,
    borderRadius: 20,
  },
  pressed: { opacity: 0.6 },
  label: { flex: 1 },
});
