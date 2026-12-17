import { StyleSheet, View } from 'react-native';
import { formatDate, formatMinutes } from '../shared/dates';
import { colors, space } from '../shared/theme';
import { Label } from '../shared/ui/Text';

const INITIALS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const HEIGHT = 96;
const MIN_BAR = 3;

type Props = {
  /** From Monday to Sunday. */
  days: string[];
  minutes: Map<string, number>;
};

export function WeekChart({ days, minutes }: Props) {
  const week = days.map((date) => ({ date, read: minutes.get(date) ?? 0 }));
  const most = Math.max(1, ...week.map(({ read }) => read));
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={week
        .map(({ date, read }) => `${formatDate(date)} : ${formatMinutes(read)}`)
        .join(', ')}
      style={styles.chart}
    >
      {week.map(({ date, read }, index) => (
        <View key={date} style={styles.day}>
          <View style={styles.track}>
            {read > 0 && (
              <View style={[styles.bar, { height: Math.max(MIN_BAR, (HEIGHT * read) / most) }]} />
            )}
          </View>
          <Label>{INITIALS[index]}</Label>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { flexDirection: 'row' },
  day: { flex: 1, alignItems: 'center', gap: space.s },
  track: {
    alignSelf: 'stretch',
    height: HEIGHT,
    alignItems: 'center',
    justifyContent: 'flex-end',
    borderBottomWidth: 1,
    borderBottomColor: colors.rule,
  },
  bar: { width: 20, backgroundColor: colors.ink },
});
