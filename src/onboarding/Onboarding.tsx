import { useEffect, useEffectEvent, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedRef, useAnimatedScrollHandler, useReducedMotion, useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';
import { accents, space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { useTypeface } from '../shared/useTypeface';
import { PageDemo } from './demos/PageDemo';
import { bookBox, type Stage } from './layout';
import { OnboardingBook } from './OnboardingBook';
import { OnboardingPage } from './OnboardingPage';
import { DOTS_HEIGHT, PageDots, Skip, skipHeight } from './PagerControls';
import { LAST, PAGES } from './pages';
import { useDemo } from './useDemo';

const SCAN = 'Scanner mon premier livre';
const LATER = 'Plus tard';

type Props = { onFinish: (next: 'scan' | 'home') => void };

/** Five full pages and one book. « Passer » jumps to the last page, which holds the two ways out. */
export function Onboarding({ onFinish }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const typeface = useTypeface();
  // Behind the system bars, on every Android too.
  const { height } = useSafeAreaFrame();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const pager = useAnimatedRef<Animated.ScrollView>();
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.set(event.contentOffset.x);
  });
  const [stages, setStages] = useState<(Stage | undefined)[]>(() => PAGES.map(() => undefined));
  const measured = stages.filter((stage) => stage !== undefined);
  const ready = measured.length === PAGES.length;
  const { demo, current, look, pose, fade } = useDemo({ scroll, width, ready, reduced });

  const goTo = (page: number, animated: boolean) => {
    pager.current?.scrollTo({ x: page * width, animated });
    // Without an animation, not every phone reports the move.
    if (!animated) scroll.set(page * width);
  };
  // A foldable that opens keeps its page, not its position in points.
  const realign = useEffectEvent(() => {
    if (current > 0) goTo(current, false);
  });
  useEffect(() => realign(), [width]);

  const measure = (index: number, next: Stage) =>
    setStages((all) => {
      const known = all[index];
      if (known?.y === next.y && known.height === next.height) return all;
      return all.map((stage, i) => (i === index ? next : stage));
    });

  return (
    <View style={styles.screen}>
      <Animated.ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        bounces={false}
        overScrollMode="never"
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={1}
        onScroll={onScroll}
      >
        {PAGES.map((page, index) => {
          const stage = stages[index];
          return (
            <OnboardingPage
              key={page.title}
              page={page}
              width={width}
              height={height}
              fontScale={fontScale}
              hidden={index !== current}
              // The last page has no « Passer »: its text needs the room.
              top={insets.top + (index < LAST ? skipHeight(typeface, fontScale) : space.s)}
              bottom={insets.bottom + DOTS_HEIGHT}
              onStage={(next) => measure(index, next)}
              demo={stage && <PageDemo {...{ demo, fade, reduced, index, stage, width }} />}
              labels={index === LAST ? [SCAN, LATER] : []}
              actions={index === LAST && (
                <>
                  <Button tone="filled" icon="camera" label={SCAN} onPress={() => onFinish('scan')} />
                  <Button label={LATER} onPress={() => onFinish('home')} />
                </>
              )}
            />
          );
        })}
      </Animated.ScrollView>
      {ready && (
        <OnboardingBook
          {...{ pose, look, fade, scroll, width, reduced }}
          offsets={PAGES.map((_, index) => index * width)}
          boxes={measured.map((stage, index) => bookBox(stage, index, width))}
        />
      )}
      {current < LAST && (
        <Skip scroll={scroll} width={width} top={insets.top} onPress={() => goTo(LAST, !reduced)} />
      )}
      <PageDots
        scroll={scroll} width={width} current={current} bottom={insets.bottom}
        onMove={(page) => goTo(page, !reduced)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Behind the first page, before it is drawn.
  screen: { flex: 1, backgroundColor: accents.peach },
});
