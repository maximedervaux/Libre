import { StyleSheet, View } from 'react-native';
import { formatDate, formatMinutes } from '../shared/dates';
import { colors, space } from '../shared/theme';
import { Label } from '../shared/ui/Text';

const INITIALS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const HEIGHT = 96;
const MIN_BAR = 3;
/** The other days, lighter than today: ink seen through the colour of the card. */
const PAST = 'rgba(31, 27, 22, 0.35)';

type Props = {
  /** From Monday to Sunday. */
  days: string[];
  minutes: Map<string, number>;
  /** Its bar stands out. */
  today: string;
};

/** Ink on a coloured card. */
export function WeekChart({ days, minutes, today }: Props) {
  const week = days.map((date) => ({ date, read: minutes.get(date) ?? 0 }));
  const most = Math.max(1, ...week.map(({ read }) => read));
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={week
        .map(({ date, read }) =>
          `${date === today ? 'Aujourd’hui' : formatDate(date)} : ${formatMinutes(read)}`)
        .join(', ')}
      style={styles.chart}
    >
      {week.map(({ date, read }, index) => (
        <View key={date} style={styles.day}>
          <View style={styles.track}>
            {read > 0 && (
              <View
                style={[
                  styles.bar,
                  { height: Math.max(MIN_BAR, (HEIGHT * read) / most) },
                  date !== today && styles.past,
                ]}
              />
            )}
          </View>
          <Label style={[styles.initial, date === today && styles.today]}>{INITIALS[index]}</Label>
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
    borderBottomColor: PAST,
  },
  bar: { width: 20, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: colors.ink },
  past: { backgroundColor: PAST },
  // Muted is too pale on a colour.
  initial: { color: colors.ink },
  today: { fontWeight: 'bold' },
});
