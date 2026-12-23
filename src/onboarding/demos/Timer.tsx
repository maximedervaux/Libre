import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useDerivedValue } from 'react-native-reanimated';
import { fonts } from '../../shared/theme';
import { lineOf } from '../../shared/typeface';
import { Hero } from '../../shared/ui/Text';
import { useTypeface } from '../../shared/useTypeface';
import { timerText } from '../timing';
import { timeOf } from '../useDemo';
import type { DemoProps } from './types';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const LARGEST = 88;

/** The timer runs under the book. Its digits are reels moved on the UI thread: nothing renders. */
export function Timer({ demo, index, strip, width }: DemoProps) {
  // Five characters of a fixed-width font, 0.6 of its size each.
  const size = Math.min(LARGEST, strip * 0.72, (width - 48) / 3);
  const text = useDerivedValue(() => timerText(timeOf(demo, index)));
  return (
    <View style={[styles.strip, { height: strip }]}>
      <Reel text={text} at={0} size={size} />
      <Reel text={text} at={1} size={size} />
      <Glyph size={size}>:</Glyph>
      <Reel text={text} at={3} size={size} />
      <Reel text={text} at={4} size={size} />
    </View>
  );
}

function Reel({ text, at, size }: { text: SharedValue<string>; at: number; size: number }) {
  const line = useLine(size);
  const roll = useAnimatedStyle(() => ({
    transform: [{ translateY: -Number(text.get().charAt(at)) * line }],
  }));
  return (
    <View style={{ height: line, overflow: 'hidden' }}>
      <Animated.View style={roll}>
        {DIGITS.map((digit) => <Glyph key={digit} size={size}>{digit}</Glyph>)}
      </Animated.View>
    </View>
  );
}

/** Height of a digit's cell, the same for the reel that moves and the text in it. */
function useLine(size: number): number {
  return lineOf(useTypeface(), size, size * 1.25);
}

// Decorative and as large as the stage allows: the system font size would not fit.
function Glyph({ children, size }: { children: string; size: number }) {
  const line = useLine(size);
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
  strip: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: { fontFamily: fonts.mono, textAlign: 'center' },
});
