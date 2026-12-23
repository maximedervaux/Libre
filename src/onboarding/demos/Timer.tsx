import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useDerivedValue } from 'react-native-reanimated';
import { colors, fonts } from '../../shared/theme';
import { Hero, Label } from '../../shared/ui/Text';
import { useTypeface } from '../../shared/useTypeface';
import { timerLayout } from '../layout';
import { barAt, timerText } from '../timing';
import { type Demo, timeOf } from '../useDemo';
import type { DemoProps } from './types';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
/** From Monday to Sunday, today: its height against the tallest. */
const WEEK = [['L', 0.45], ['M', 0.7], ['M', 0.3], ['J', 0.85], ['V', 0.55], ['S', 0.75], ['D', 1]] as const;
/** The initials, and the least height of a chart that has room for them. */
const INITIALS = 24;
const READABLE = 90;

/** The timer fills the page, then the week rises under it. Its digits are reels: nothing renders. */
export function Timer({ demo, index, height, width }: DemoProps) {
  const { size, line, gap, chart } = timerLayout(height, width, useTypeface());
  const text = useDerivedValue(() => timerText(timeOf(demo, index)));
  const initials = chart >= READABLE;
  const tallest = chart - (initials ? INITIALS : 0);
  return (
    <View style={[styles.scene, { gap }]}>
      <View style={styles.row}>
        <Reel text={text} at={0} {...{ size, line }} />
        <Reel text={text} at={1} {...{ size, line }} />
        <Glyph {...{ size, line }}>:</Glyph>
        <Reel text={text} at={3} {...{ size, line }} />
        <Reel text={text} at={4} {...{ size, line }} />
      </View>
      <View style={[styles.row, { width: size * 2.9, height: chart }]}>
        {WEEK.map(([initial, share], day) => (
          <View key={day} style={styles.day}>
            <Bar {...{ demo, index, day }} height={tallest * share} />
            {initials && <Label allowFontScaling={false} style={styles.initial}>{initial}</Label>}
          </View>
        ))}
      </View>
    </View>
  );
}

type BarProps = { demo: Demo; index: number; day: number; height: number };

/**
 * Slid up from behind the bottom of its own place: its corners keep their shape. It starts one
 * point lower: rounding would leave a hairline.
 */
function Bar({ demo, index, day, height }: BarProps) {
  const rise = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - barAt(day, timeOf(demo, index))) * (height + 1) }],
  }));
  return (
    <View style={[styles.track, { height }]}>
      <Animated.View style={[styles.bar, day === WEEK.length - 1 && styles.today, rise]} />
    </View>
  );
}

type Cell = { size: number; line: number };

function Reel({ text, at, size, line }: { text: SharedValue<string>; at: number } & Cell) {
  const roll = useAnimatedStyle(() => ({
    transform: [{ translateY: -Number(text.get().charAt(at)) * line }],
  }));
  return (
    <View style={{ height: line, overflow: 'hidden' }}>
      <Animated.View style={roll}>
        {DIGITS.map((digit) => <Glyph key={digit} {...{ size, line }}>{digit}</Glyph>)}
      </Animated.View>
    </View>
  );
}

// Decorative and as large as the stage allows: the system font size would not fit.
function Glyph({ children, size, line }: { children: string } & Cell) {
  return (
    <Hero
      allowFontScaling={false}
      style={[styles.glyph, { fontSize: size, lineHeight: line, height: line }]}
    >
      {children}
    </Hero>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row' },
  glyph: { fontFamily: fonts.mono, textAlign: 'center' },
  day: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  track: { width: '56%', overflow: 'hidden' },
  bar: { flex: 1, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: colors.faded },
  today: { backgroundColor: colors.ink },
  // Muted is too pale on a colour.
  initial: { height: INITIALS, lineHeight: INITIALS, color: colors.ink },
});
