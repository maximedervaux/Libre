import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedRef, useAnimatedScrollHandler, useReducedMotion, useSharedValue,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CarouselDots } from '../home/CarouselDots';
import { space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Body } from '../shared/ui/Text';
import { OnboardingPage } from './OnboardingPage';
import { PAGES } from './pages';

const LAST = PAGES.length - 1;

type Props = { onFinish: (next: 'scan' | 'home') => void };

/** Four pages side by side. « Passer » jumps to the last one, which holds the two ways out. */
export function Onboarding({ onFinish }: Props) {
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const pager = useAnimatedRef<Animated.ScrollView>();
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.set(event.contentOffset.x);
  });
  const [page, setPage] = useState(0);
  const offsets = PAGES.map((_, index) => index * width);

  const skip = () => {
    pager.current?.scrollTo({ x: LAST * width, animated: !reduced });
    setPage(LAST);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        {page < LAST && (
          <Pressable accessibilityRole="button" onPress={skip} hitSlop={space.s} style={styles.skip}>
            <Body>Passer</Body>
          </Pressable>
        )}
      </View>
      <Animated.ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        onMomentumScrollEnd={(event) =>
          setPage(Math.round(event.nativeEvent.contentOffset.x / width))
        }
        style={styles.pager}
      >
        {PAGES.map((item, index) => (
          <OnboardingPage key={item.title} page={item} width={width}>
            {index === LAST && (
              <View style={styles.actions}>
                <Button
                  tone="filled"
                  icon="camera"
                  label="Scanner mon premier livre"
                  onPress={() => onFinish('scan')}
                />
                <Button label="Plus tard" onPress={() => onFinish('home')} />
              </View>
            )}
          </OnboardingPage>
        ))}
      </Animated.ScrollView>
      <View style={styles.dots}>
        <CarouselDots scroll={scroll} offsets={offsets} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // Same height with or without « Passer »: the pages do not jump when it goes.
  top: { minHeight: 44, flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: space.m },
  skip: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end' },
  pager: { flex: 1 },
  actions: { gap: space.s },
  dots: { paddingVertical: space.m },
});
