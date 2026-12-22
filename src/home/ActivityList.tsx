import { Pressable, StyleSheet, View } from 'react-native';
import { openBook } from '../books/BookRow';
import { colors, space } from '../shared/theme';
import { Body, Muted } from '../shared/ui/Text';
import { type Activity, activityLabel } from './activity';

export function ActivityList({ activity }: { activity: Activity[] }) {
  return (
    <View>
      {activity.map((action, index) => (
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
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 44,
    paddingVertical: space.s,
    borderBottomWidth: 1,
    borderBottomColor: colors.rule,
  },
  pressed: { opacity: 0.6 },
});
