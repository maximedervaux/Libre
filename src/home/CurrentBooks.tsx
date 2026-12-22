import { useLayoutEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { type Accent, space } from '../shared/theme';
import { Muted } from '../shared/ui/Text';
import type { CurrentBook } from './activity';
import { BookCard } from './BookCard';
import { CARD_GAP, carouselLayout } from './carousel';
import { CarouselDots } from './CarouselDots';

/** One soft colour per card, in turn. */
const TONES: Accent[] = ['butter', 'sage', 'lavender', 'peach'];

/** The books being read, one card each, side by side: the edge of the next one shows. */
export function CurrentBooks({ books }: { books: CurrentBook[] }) {
  // The carousel runs from one edge of the screen to the other, past the screen's margin.
  const { width } = useWindowDimensions();
  const { cardWidth, interval, offsets } = carouselLayout(width, space.m, books.length);
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.set(event.contentOffset.x);
  });
  // A book left or came: the carousel starts again at the first card (see `key` below), and so
  // does the value that turns the covers and moves the dots.
  useLayoutEffect(() => {
    scroll.set(0);
  }, [books.length, scroll]);

  if (books.length === 0) return <Muted>Aucun livre en cours. Prenez votre temps.</Muted>;
  const several = books.length > 1;
  const cards = books.map((current, index) => (
    <BookCard
      key={current.book.id}
      {...current}
      width={cardWidth}
      tone={TONES[index % TONES.length] ?? 'butter'}
      position={several ? `${index + 1} sur ${books.length}` : null}
      scroll={scroll}
      turns={several}
      stop={offsets[index] ?? 0}
      interval={interval}
    />
  ));
  if (!several) return <View>{cards}</View>;
  return (
    <View style={styles.carousel}>
      <Animated.ScrollView
        key={books.length}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToOffsets={offsets}
        decelerationRate="fast"
        disableIntervalMomentum
        onScroll={onScroll}
        style={styles.bleed}
        contentContainerStyle={styles.cards}
      >
        {cards}
      </Animated.ScrollView>
      <CarouselDots scroll={scroll} offsets={offsets} />
    </View>
  );
}

const styles = StyleSheet.create({
  carousel: { gap: space.m },
  bleed: { marginHorizontal: -space.m },
  cards: { paddingHorizontal: space.m, gap: CARD_GAP },
});
