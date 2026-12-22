import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { openBook } from '../books/BookRow';
import { colors, space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Body, Muted } from '../shared/ui/Text';
import { type Activity, activityLabel } from './activity';

const FEW = 3;

/** The last three, then all of them on demand. */
export function ActivityList({ activity }: { activity: Activity[] }) {
  const [all, setAll] = useState(false);
  return (
    <View style={styles.list}>
      {(all ? activity : activity.slice(0, FEW)).map((action, index) => (
        <Pressable
          key={index}
          accessibilityRole="button"
          onPress={() => openBook(action.bookId)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <Body numberOfLines={1}>{action.title}</Body>
          <Muted>{activityLabel(action)}</Muted>
        </Pressable>
      ))}
      {activity.length > FEW && (
        <Button label={all ? 'Voir moins' : 'Voir plus'} onPress={() => setAll(!all)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.s },
  row: {
    minHeight: 44,
    paddingVertical: space.s,
    borderBottomWidth: 1,
    borderBottomColor: colors.rule,
  },
  pressed: { opacity: 0.6 },
});
