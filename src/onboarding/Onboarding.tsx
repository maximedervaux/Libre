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
import { OnboardingPage } from './OnboardingPage';
import { DOTS_HEIGHT, PageDots, Skip, skipHeight } from './PagerControls';
import { LAST, PAGES } from './pages';
import { useDemo } from './useDemo';

const SCAN = 'Scanner mon premier livre';
const IMPORT = 'J’ai déjà une liste ailleurs';
const LATER = 'Plus tard';

/** Where the reader goes on from the last page. */
export type Next = 'scan' | 'import' | 'home';

type Props = { onFinish: (next: Next) => void };

/** Five full pages, each with its scene. « Passer » jumps to the last page, which holds the ways out. */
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
  /** The height of each stage, once measured. */
  const [stages, setStages] = useState<(number | undefined)[]>(() => PAGES.map(() => undefined));
  const ready = stages.every((stage) => stage !== undefined);
  const { demo, current } = useDemo({ scroll, width, ready, reduced });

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

  const measure = (index: number, height: number) =>
    setStages((all) => (all[index] === height ? all : all.map((known, i) => (i === index ? height : known))));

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
              demo={stage !== undefined && <PageDemo {...{ demo, index, width }} height={stage} />}
              labels={index === LAST ? [SCAN, IMPORT, LATER] : []}
              actions={index === LAST && (
                <>
                  <Button tone="filled" icon="camera" label={SCAN} onPress={() => onFinish('scan')} />
                  <Button label={IMPORT} onPress={() => onFinish('import')} />
                  <Button label={LATER} onPress={() => onFinish('home')} />
                </>
              )}
            />
          );
        })}
      </Animated.ScrollView>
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
