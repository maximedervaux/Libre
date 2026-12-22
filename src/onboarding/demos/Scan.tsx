import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { colors } from '../../shared/theme';
import { part, SCAN, smooth, spring } from '../timing';
import { type Demo, timeOf } from '../useDemo';
import type { DemoProps } from './types';

/** Widths of the bars and of the gaps, in turn. */
const BARS = [2, 2, 1, 3, 3, 1, 1, 2, 4, 1, 2, 3, 1, 1, 3, 2, 2, 1, 1, 4, 2, 2, 1, 1, 3, 2, 1, 3, 2, 1, 2];
const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;
const CORNER = 26;

/** A frame reads a barcode, then opens to let the book out. */
export function Scan({ demo, index, box, width }: DemoProps) {
  const wide = Math.min(width * 0.62, box.height);
  const code = { width: wide, height: wide * 0.6 };
  const book = { width: box.height * 0.92, height: box.height * 1.22 };

  const card = useAnimatedStyle(() => {
    const gone = smooth(part(timeOf(demo, index), SCAN.found, SCAN.found + 250));
    return { opacity: 1 - gone, transform: [{ scale: 1 - 0.15 * gone }] };
  });
  const beam = useAnimatedStyle(() => {
    const swept = part(timeOf(demo, index), SCAN.sweep[0], SCAN.sweep[1]);
    // Down, then up again.
    const reach = -Math.cos(2 * Math.PI * smooth(swept)) * 0.4 * code.height;
    return { opacity: swept > 0 && swept < 1 ? 1 : 0, transform: [{ translateY: reach }] };
  });

  return (
    <View style={[styles.center, { top: box.center }]}>
      <Animated.View
        style={[
          styles.card,
          { width: code.width * 0.8, height: code.height * 0.66, top: -code.height * 0.33 },
          card,
        ]}
      >
        {BARS.map((bar, i) => (
          <View key={i} style={{ flex: bar, backgroundColor: i % 2 === 0 ? colors.ink : undefined }} />
        ))}
      </Animated.View>
      <Animated.View style={[styles.beam, { width: code.width * 0.94 }, beam]} />
      {CORNERS.map(([x, y]) => (
        <Corner key={`${x}${y}`} {...{ demo, index, x, y, code, book }} />
      ))}
    </View>
  );
}

type Size = { width: number; height: number };
type CornerProps = { demo: Demo; index: number; x: 1 | -1; y: 1 | -1; code: Size; book: Size };

function Corner({ demo, index, x, y, code, book }: CornerProps) {
  const move = useAnimatedStyle(() => {
    const opened = spring(part(timeOf(demo, index), SCAN.found, SCAN.found + 600));
    const frame = {
      width: code.width + (book.width - code.width) * opened,
      height: code.height + (book.height - code.height) * opened,
    };
    return {
      transform: [
        { translateX: (x * (frame.width - CORNER)) / 2 },
        { translateY: (y * (frame.height - CORNER)) / 2 },
      ],
    };
  });
  const sides = {
    borderLeftWidth: x < 0 ? 3 : 0,
    borderRightWidth: x > 0 ? 3 : 0,
    borderTopWidth: y < 0 ? 3 : 0,
    borderBottomWidth: y > 0 ? 3 : 0,
  };
  return <Animated.View style={[styles.corner, sides, move]} />;
}

const styles = StyleSheet.create({
  // A point in the middle of the stage: everything is placed around it.
  center: { position: 'absolute', left: 0, right: 0, height: 0, alignItems: 'center' },
  card: {
    position: 'absolute',
    flexDirection: 'row',
    padding: 12,
    borderRadius: 8,
    backgroundColor: colors.paper,
  },
  beam: { position: 'absolute', top: -1.5, height: 3, borderRadius: 2, backgroundColor: colors.danger },
  corner: { position: 'absolute', top: -CORNER / 2, width: CORNER, height: CORNER, borderColor: colors.ink },
});
