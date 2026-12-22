import { memo, useMemo, useRef, useState } from 'react';
import {
  type GestureResponderEvent, Pressable, ScrollView, type ScrollViewInstance, StyleSheet,
  useWindowDimensions, View,
} from 'react-native';
import { formatDate, formatMinutes } from '../shared/dates';
import { colors, space } from '../shared/theme';
import { Label, Muted } from '../shared/ui/Text';
import { useTypeface } from '../shared/useTypeface';
import { type Day, monthLabels, yearGrid } from './stats';

const CELL = 12;
const GAP = 3;
const PITCH = CELL + GAP;
/** Room for "janv." and a space after it, and the height of its line, at the normal font size. */
const MONTH_WIDTH = 45;
const MONTH_HEIGHT = 18;

type Props = { minutes: Map<string, number>; today: string };

export function YearGrid({ minutes, today }: Props) {
  const scroll = useRef<ScrollViewInstance>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const { fontScale } = useWindowDimensions();
  const { width } = useTypeface();
  const weeks = useMemo(() => yearGrid(minutes, today), [minutes, today]);
  const months = useMemo(
    () => monthLabels(weeks, Math.ceil((MONTH_WIDTH * width * fontScale) / PITCH)),
    [weeks, width, fontScale],
  );
  const days = weeks.flat();
  const daysRead = days.filter((day) => day !== null && day.minutes > 0).length;
  const shown = days.find((day) => day?.date === selected); // the window may have moved since

  // One touch area for the whole grid: a cell is too small, and there are 371 of them.
  function select({ nativeEvent: { locationX, locationY } }: GestureResponderEvent) {
    const day = weeks[Math.floor(locationX / PITCH)]?.[Math.floor(locationY / PITCH)];
    if (day) setSelected(day.date);
  }

  return (
    <View style={styles.grid}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${daysRead} ${daysRead > 1 ? 'jours' : 'jour'} de lecture sur douze mois`}
      >
        <ScrollView
          ref={scroll}
          horizontal
          showsHorizontalScrollIndicator={false}
          importantForAccessibility="no-hide-descendants"
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
        >
          <View>
            <View style={{ height: MONTH_HEIGHT * fontScale }}>
              {months.map(({ week, name }) => (
                <Label key={week} numberOfLines={1} style={[styles.month, { left: week * PITCH }]}>
                  {name}
                </Label>
              ))}
            </View>
            <Pressable onPress={select}>
              {/* Not touchable, so that the position is given within the whole grid. */}
              <View pointerEvents="none" style={styles.weeks}>
                {weeks.map((week, index) => (
                  <Week key={index} levels={levelsOf(week)} />
                ))}
              </View>
            </Pressable>
          </View>
        </ScrollView>
      </View>
      {shown && <Muted>{`${formatDate(shown.date)} : ${formatMinutes(shown.minutes)}`}</Muted>}
    </View>
  );
}

const TO_COME = '-';

function levelsOf(week: (Day | null)[]): string {
  return week.map((day) => day?.level ?? TO_COME).join('');
}

/** Takes a plain string: noting a reading only renders the week it changes. */
const Week = memo(function Week({ levels }: { levels: string }) {
  return (
    <View style={styles.week}>
      {Array.from(levels, (level, index) => (
        <View
          key={index}
          style={[
            styles.cell,
            level !== TO_COME && { backgroundColor: colors.levels[Number(level)] },
          ]}
        />
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  grid: { gap: space.s },
  month: { position: 'absolute' },
  weeks: { flexDirection: 'row', gap: GAP },
  week: { gap: GAP },
  cell: { width: CELL, height: CELL, borderRadius: 2 },
});
