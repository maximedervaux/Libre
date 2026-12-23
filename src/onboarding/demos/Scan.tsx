import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { accents, colors } from '../../shared/theme';
import { Body, Title } from '../../shared/ui/Text';
import { BOOK, COVER_RATIO, sheetLayout } from '../layout';
import { scanAt, smooth } from '../timing';
import { type Demo, timeOf } from '../useDemo';
import type { DemoProps } from './types';

/** Widths of the bars and of the gaps, in turn. */
const BARS = [2, 2, 1, 3, 3, 1, 1, 2, 4, 1, 2, 3, 1, 1, 3, 2, 2, 1, 1, 4, 2, 2, 1, 1, 3, 2, 1, 3, 2, 1, 2];
const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;
const CORNER = 26;

/** A beam reads a barcode; the sheet of its book comes out of it, flat, and stays alone. */
export function Scan({ demo, index, height, width }: DemoProps) {
  const sheet = sheetLayout(height, width);
  const frame = { width: sheet.width * 0.76, height: sheet.height * 0.8 };

  const code = useAnimatedStyle(() => ({ opacity: scanAt(timeOf(demo, index)).code }));
  const beam = useAnimatedStyle(() => {
    const swept = scanAt(timeOf(demo, index)).beam;
    return {
      opacity: swept > 0 && swept < 1 ? 1 : 0,
      transform: [{ translateY: (smooth(swept) - 0.5) * 0.8 * frame.height }],
    };
  });

  return (
    <View style={[styles.center, { top: height / 2 }]}>
      <Animated.View
        style={[
          styles.code,
          { width: frame.width * 0.8, height: frame.height * 0.66, top: -frame.height * 0.33 },
          { padding: frame.height * 0.08 },
          code,
        ]}
      >
        {BARS.map((bar, i) => (
          <View key={i} style={{ flex: bar, backgroundColor: i % 2 === 0 ? colors.ink : undefined }} />
        ))}
      </Animated.View>
      <Animated.View style={[styles.beam, { width: frame.width * 0.94 }, beam]} />
      {CORNERS.map(([x, y]) => (
        <Corner key={`${x}${y}`} {...{ demo, index, x, y, frame, sheet }} />
      ))}
      <Sheet {...{ demo, index, sheet }} />
    </View>
  );
}

type Size = { width: number; height: number };
type CornerProps = { demo: Demo; index: number; x: 1 | -1; y: 1 | -1; frame: Size; sheet: Size };

function Corner({ demo, index, x, y, frame, sheet }: CornerProps) {
  const size = Math.min(CORNER, frame.height * 0.3);
  const move = useAnimatedStyle(() => {
    const opened = scanAt(timeOf(demo, index)).frame;
    const across = frame.width + (sheet.width - frame.width) * opened;
    const down = frame.height + (sheet.height - frame.height) * opened;
    return {
      opacity: 1 - opened,
      transform: [{ translateX: (x * (across - size)) / 2 }, { translateY: (y * (down - size)) / 2 }],
    };
  });
  const sides = {
    borderLeftWidth: x < 0 ? 3 : 0,
    borderRightWidth: x > 0 ? 3 : 0,
    borderTopWidth: y < 0 ? 3 : 0,
    borderBottomWidth: y > 0 ? 3 : 0,
  };
  return <Animated.View style={[styles.corner, { width: size, height: size, top: -size / 2 }, sides, move]} />;
}

type SheetProps = { demo: Demo; index: number; sheet: ReturnType<typeof sheetLayout> };

function Sheet({ demo, index, sheet: { width, height, padding, title, author } }: SheetProps) {
  const come = useAnimatedStyle(() => {
    const { code, sheet } = scanAt(timeOf(demo, index));
    return { opacity: 1 - code, transform: [{ scale: 0.6 + 0.4 * sheet }] };
  });
  const said = useAnimatedStyle(() => {
    const { text } = scanAt(timeOf(demo, index));
    return { opacity: text, transform: [{ translateX: (1 - text) * -padding }] };
  });
  const cover = height - 2 * padding;
  return (
    <Animated.View style={[styles.sheet, { width, height, padding, gap: padding, top: -height / 2 }, come]}>
      <View style={[styles.cover, { width: cover * COVER_RATIO, height: cover }]}>
        <Title {...LINE} style={{ fontSize: cover * 0.105 }}>{BOOK.title}</Title>
        <View style={[styles.rule, { width: cover * 0.16 }]} />
        <Body {...LINE} style={{ fontSize: cover * 0.065, lineHeight: cover * 0.105 }}>{BOOK.author}</Body>
      </View>
      <Animated.View style={[styles.said, said]}>
        <Title {...LINE} style={{ fontSize: title }}>{BOOK.title}</Title>
        <Body {...LINE} style={{ fontSize: author, lineHeight: author * 1.5 }}>{BOOK.author}</Body>
      </Animated.View>
    </Animated.View>
  );
}

// Decorative and as large as the stage allows: the system font size would not fit.
const LINE = { allowFontScaling: false, numberOfLines: 1 } as const;

const styles = StyleSheet.create({
  // A point in the middle of the stage: everything is placed around it.
  center: { position: 'absolute', left: 0, right: 0, height: 0, alignItems: 'center' },
  code: { position: 'absolute', flexDirection: 'row', borderRadius: 8, backgroundColor: colors.paper },
  beam: { position: 'absolute', top: -1.5, height: 3, borderRadius: 2, backgroundColor: colors.danger },
  corner: { position: 'absolute', borderColor: colors.ink },
  sheet: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    backgroundColor: colors.paper,
  },
  cover: { alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: accents.peach },
  rule: { height: 1, backgroundColor: colors.ink },
  said: { flex: 1 },
});
