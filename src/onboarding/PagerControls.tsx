import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { CarouselDots } from '../home/CarouselDots';
import { space } from '../shared/theme';
import { lineOf, type Typeface } from '../shared/typeface';
import { Body } from '../shared/ui/Text';
import { LAST, PAGES } from './pages';

/** The dots and the space around them. */
export const DOTS_HEIGHT = 44;
/** One line of `Body`, at least 44 points. The pages keep this height clear. */
export const skipHeight = (typeface: Typeface, fontScale: number) =>
  Math.max(44, Math.ceil(lineOf(typeface, 17, 25) * fontScale));
/** Swiping fast through several pages only announces the last one. */
const SETTLED = 400;

type SkipProps = { scroll: SharedValue<number>; width: number; top: number; onPress: () => void };

/** Laid over the pages: nothing moves when it goes. It has faded out by then. */
export function Skip({ scroll, width, top, onPress }: SkipProps) {
  const fading = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, (LAST - 0.5 - scroll.get() / width) * 2)),
  }));
  return (
    <Animated.View style={[styles.skip, { top }, fading]}>
      <Pressable accessibilityRole="button" onPress={onPress} hitSlop={space.s} style={styles.target}>
        <Body>Passer</Body>
      </Pressable>
    </Animated.View>
  );
}

type DotsProps = {
  scroll: SharedValue<number>;
  width: number;
  current: number;
  bottom: number;
  onMove: (page: number) => void;
};

/** Where one is. For a screen reader: says the page, and moves from one to the next. */
export function PageDots({ scroll, width, current, bottom, onMove }: DotsProps) {
  const position = `Page ${current + 1} sur ${PAGES.length}`;
  const title = PAGES[current]?.title ?? '';
  const announced = useRef(0);
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (announced.current === current) return;
      announced.current = current;
      // Queued on iOS: « Passer » going away moves the focus, whose reading would cut it.
      AccessibilityInfo.announceForAccessibilityWithOptions(`${position}. ${title}`, { queue: true });
    }, SETTLED);
    return () => clearTimeout(timeout);
  }, [current, position, title]);

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Présentation"
      accessibilityValue={{ text: position }}
      accessibilityActions={[
        { name: 'increment', label: 'Page suivante' },
        { name: 'decrement', label: 'Page précédente' },
      ]}
      onAccessibilityAction={({ nativeEvent: { actionName } }) => {
        const next = current + (actionName === 'increment' ? 1 : -1);
        if (next >= 0 && next <= LAST) onMove(next);
      }}
      style={[styles.dots, { bottom }]}
    >
      <CarouselDots scroll={scroll} offsets={PAGES.map((_, index) => index * width)} />
    </View>
  );
}

const styles = StyleSheet.create({
  skip: { position: 'absolute', right: space.m },
  target: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end' },
  dots: {
    position: 'absolute', alignSelf: 'center', height: DOTS_HEIGHT, minWidth: 120, justifyContent: 'center',
  },
});
