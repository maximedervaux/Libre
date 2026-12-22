import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  clamp, type SharedValue, useAnimatedStyle, useReducedMotion,
} from 'react-native-reanimated';
import { Edge } from '../book3d/Edge';
import { useFinish } from '../book3d/FinishProvider';
import { Ribbon } from '../book3d/Ribbon';
import { openBook } from '../books/BookRow';
import { formatPlace } from '../notes/notes';
import { progressView } from '../notes/progress';
import { ProgressBar } from '../notes/ProgressBar';
import { useProgressMode } from '../notes/useProgressMode';
import { AddTimeButton } from '../readings/AddTimeButton';
import { type Accent, colors, space } from '../shared/theme';
import { Card } from '../shared/ui/Card';
import { Cover } from '../shared/ui/Cover';
import { Body, Muted } from '../shared/ui/Text';
import { useTypeface } from '../shared/useTypeface';
import { CardTimer } from '../timer/BookTimer';
import type { CurrentBook } from './activity';
import { cardLabel } from './cardLabel';

const COVER_WIDTH = 112;
const COVER_HEIGHT = COVER_WIDTH * 1.5;
/** A coloured fore-edge shows as a sliver beside the cover, as if the book were half turned. */
const EDGE_WIDTH = 5;
const TEXT_WIDTH = 140;
/** How far a cover turns as its card leaves the middle. */
const MAX_TURN_DEG = 24;

type Props = CurrentBook & {
  width: number;
  tone: Accent;
  /** Its place among the cards, read with its label when there are several: "2 sur 3". */
  position: string | null;
  /** The scroll position, and where it stops for this card: the cover turns between the two. */
  scroll: SharedValue<number>;
  /** False for a card alone, which never moves. */
  turns: boolean;
  stop: number;
  interval: number;
};

export function BookCard(props: Props) {
  const { book, bookmark, progress, width, tone, position, scroll, turns, stop, interval } = props;
  const { id, title, author, cover } = book;
  const reduced = useReducedMotion();
  const { finish } = useFinish();
  const { accessibility } = useProgressMode();
  // With a large system font, or a wide one, the text goes under the cover instead of being squeezed.
  const { fontScale } = useWindowDimensions();
  const typeface = useTypeface();
  const stacked = COVER_WIDTH + TEXT_WIDTH * typeface.width * fontScale + 3 * space.m > width;
  const turn = useAnimatedStyle(() => {
    if (reduced || !turns) return {};
    const progress = clamp((scroll.get() - stop) / interval, -1, 1);
    return { transform: [{ perspective: 800 }, { rotateY: `${-progress * MAX_TURN_DEG}deg` }] };
  });

  return (
    <Card tone={tone} style={[styles.card, { width }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={cardLabel(props, position)}
        {...(progressView(progress) && accessibility)}
        onPress={() => openBook(id)}
        style={({ pressed }) => [styles.summary, stacked && styles.stacked, pressed && styles.pressed]}
      >
        <Animated.View style={turn}>
          {finish.ribbon !== 'none' && (
            <Ribbon ribbon={finish.ribbon} width={COVER_WIDTH} height={COVER_HEIGHT} tucked={false} />
          )}
          {finish.edge !== 'paper' && (
            <View style={styles.edge}>
              <Edge edge={finish.edge} />
            </View>
          )}
          <Cover name={cover} title={title} width={COVER_WIDTH} />
        </Animated.View>
        <View style={[styles.text, !stacked && styles.beside]}>
          <View>
            <Body numberOfLines={3}>{title}</Body>
            {author !== '' && <Muted numberOfLines={2} style={styles.ink}>{author}</Muted>}
          </View>
          {bookmark && (
            <View>
              <Body numberOfLines={3} style={styles.place}>{formatPlace(bookmark)}</Body>
              {bookmark.text !== '' && (
                <Muted numberOfLines={2} style={styles.ink}>{bookmark.text}</Muted>
              )}
            </View>
          )}
          <ProgressBar progress={progress} onPress={() => openBook(id)} />
        </View>
      </Pressable>
      <CardTimer bookId={id} bookmark={bookmark} />
      <AddTimeButton bookId={id} />
    </Card>
  );
}

const styles = StyleSheet.create({
  // Fills the height of the tallest card; the buttons stay at the bottom.
  card: { flexGrow: 1 },
  summary: { flexGrow: 1, flexDirection: 'row', gap: space.m, paddingBottom: space.s },
  stacked: { flexDirection: 'column' },
  pressed: { opacity: 0.6 },
  edge: {
    position: 'absolute', left: COVER_WIDTH, top: 2, width: EDGE_WIDTH, height: COVER_HEIGHT - 4, overflow: 'hidden',
  },
  text: { gap: space.m },
  beside: { flex: 1 },
  // Muted is too pale on a colour: the text stays ink.
  ink: { color: colors.ink },
  place: { fontSize: 19, lineHeight: 26 },
});
