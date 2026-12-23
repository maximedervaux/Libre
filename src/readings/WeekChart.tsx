import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, space } from '../shared/theme';
import { Body, Label } from '../shared/ui/Text';
import { longestLine, type WeekDay, weekOf } from './week';

const INITIALS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const HEIGHT = 96;
const MIN_BAR = 3;
const MARK = 5;

type Props = {
  /** From Monday to Sunday. */
  days: string[];
  minutes: Map<string, number>;
  /** Its bar stands out. Also give it as the `key`: a new day forgets the one chosen before. */
  today: string;
};

/** Ink on a coloured card: a bar per day, and a line for the day touched, today at first. */
export function WeekChart({ days, minutes, today }: Props) {
  const [chosen, setChosen] = useState(today);
  // On leaving, so that today is already there on the way back.
  useFocusEffect(useCallback(() => () => setChosen(today), [today]));
  const week = weekOf(days, minutes, today);
  return (
    <View style={styles.week}>
      <View style={styles.chart}>
        {week.map((day, index) => (
          <DayColumn
            key={day.date}
            day={day}
            initial={INITIALS[index] ?? ''}
            isToday={day.date === today}
            selected={day.date === chosen}
            onPress={() => setChosen(day.date)}
          />
        ))}
      </View>
      <View>
        {/* The longest line keeps the place of the others: with a large font, it takes two rows. */}
        <Body
          style={styles.hidden}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {longestLine(week)}
        </Body>
        <Body style={styles.over}>{week.find(({ date }) => date === chosen)?.line}</Body>
      </View>
    </View>
  );
}

type ColumnProps = {
  day: WeekDay;
  initial: string;
  isToday: boolean;
  selected: boolean;
  onPress: () => void;
};

/** The whole column is touched, and is one button for a screen reader. */
function DayColumn({ day, initial, isToday, selected, onPress }: ColumnProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={day.line}
      accessibilityState={{ selected, disabled: day.toCome }}
      disabled={day.toCome}
      onPress={onPress}
      style={styles.day}
    >
      <View style={styles.track}>
        {day.share > 0 && (
          <View
            style={[
              styles.bar,
              { height: Math.max(MIN_BAR, HEIGHT * day.share) },
              !isToday && styles.otherDay,
            ]}
          />
        )}
      </View>
      <View style={styles.foot}>
        {/* The day chosen: its initial in a full pill, like the choices of the app. The key makes a
            new view: Android draws a square when a background comes to one already there. */}
        <View key={String(selected)} style={[styles.pill, selected && styles.selected]}>
          <Label style={[styles.initial, isToday && styles.today, selected && styles.onInk]}>
            {initial}
          </Label>
        </View>
        {/* Today, chosen or not: a dot under its initial. */}
        <View style={[styles.mark, isToday && styles.marked]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  week: { gap: space.s },
  // Into the padding of the card: columns of 44 points on most phones.
  chart: { flexDirection: 'row', marginHorizontal: -space.s },
  day: { flex: 1, alignItems: 'center', gap: space.s },
  track: {
    alignSelf: 'stretch',
    height: HEIGHT,
    alignItems: 'center',
    justifyContent: 'flex-end',
    borderBottomWidth: 1,
    borderBottomColor: colors.faded,
  },
  bar: { width: 20, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: colors.ink },
  otherDay: { backgroundColor: colors.faded },
  foot: { alignItems: 'center', gap: 4 },
  // Grows with the font.
  pill: {
    minWidth: 24,
    minHeight: 24,
    paddingHorizontal: 6,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { backgroundColor: colors.ink },
  // Muted is too pale on a colour. No spacing: it would push the letter off the centre.
  initial: { color: colors.ink, letterSpacing: 0 },
  today: { fontWeight: 'bold' },
  onInk: { color: colors.paper },
  mark: { width: MARK, height: MARK, borderRadius: MARK / 2 },
  marked: { backgroundColor: colors.ink },
  hidden: { opacity: 0 },
  over: { position: 'absolute', top: 0, left: 0, right: 0 },
});
