import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { progressColors, space } from '../shared/theme';
import { Muted } from '../shared/ui/Text';
import { type ProgressMode, progressView, type ReadingProgress } from './progress';
import { useProgressMode } from './useProgressMode';

type Props = {
  progress: ReadingProgress | null;
  /** On its own, changes the page. In a card, does what a short press on the card does. */
  onPress: () => void;
  /**
   * Inside a card that is one button: the card then speaks for the progress, and carries
   * `accessibility` from `useProgressMode`.
   */
  inCard?: boolean;
};

/**
 * A thin bar and « Page 142 sur 380 » or « 37 % »: a long press goes from one to the other.
 * « Page 142 » alone without a total, and nothing to go to. On its own, « Changer » ends the line.
 */
export function ProgressBar({ progress, onPress, inCard = false }: Props) {
  const { mode, toggle, accessibility } = useProgressMode();
  const view = progressView(progress);
  if (view === null) return null;
  const { inPages, inPercent, ratio, spoken } = view;
  const switches = ratio !== null;
  // Until the mode is known, keeps the place of the text: showing the pages could be wrong.
  const text =
    mode === null ? (
      <Muted style={styles.hidden}>{inPages}</Muted>
    ) : (
      <Texts mode={mode} inPages={inPages} inPercent={inPercent} />
    );
  return (
    <Pressable
      {...(!inCard && switches && accessibility)}
      accessible={!inCard}
      importantForAccessibility={inCard ? 'no-hide-descendants' : 'auto'}
      accessibilityRole={inCard ? undefined : 'button'}
      accessibilityLabel={inCard ? undefined : spoken}
      accessibilityHint={inCard ? undefined : 'Change la page'}
      // In a card, the card is the one to focus.
      focusable={!inCard}
      onPress={onPress}
      onLongPress={switches ? toggle : undefined}
      style={({ pressed }) => [styles.progress, pressed && styles.pressed]}
    >
      {ratio !== null && (
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${ratio * 100}%` }]} />
        </View>
      )}
      {inCard ? (
        text
      ) : (
        <View style={styles.line}>
          <View style={styles.shrink}>{text}</View>
          {/* A sign only: the whole line is the button, and its label and hint say it. */}
          <Muted style={styles.change}>Changer</Muted>
        </View>
      )}
    </Pressable>
  );
}

/** Both texts are always there, one over the other: the longer one, in pages, sets the height. */
function Texts({ mode, inPages, inPercent }: { mode: ProgressMode; inPages: string; inPercent: string }) {
  const target = mode === 'percent' ? 1 : 0;
  const percent = useSharedValue(target);
  useEffect(() => {
    // Immediate when the phone reduces motion: Reanimated's default.
    percent.set(withTiming(target, { duration: 200 }));
  }, [percent, target]);
  const pagesStyle = useAnimatedStyle(() => ({ opacity: 1 - percent.get() }));
  const percentStyle = useAnimatedStyle(() => ({ opacity: percent.get() }));
  return (
    <View>
      <Animated.View style={pagesStyle}>
        <Muted style={styles.text}>{inPages}</Muted>
      </Animated.View>
      <Animated.View style={[styles.over, percentStyle]}>
        <Muted style={styles.text}>{inPercent}</Muted>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Grows with the text; at least 44 points to press.
  progress: { minHeight: 44, justifyContent: 'center', gap: space.s },
  pressed: { opacity: 0.6 },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: progressColors.track,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 4, backgroundColor: progressColors.fill },
  // « Changer » goes under the text when large text leaves no room.
  line: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: space.m },
  shrink: { flexShrink: 1 },
  change: { color: progressColors.text, textDecorationLine: 'underline' },
  text: { color: progressColors.text },
  hidden: { opacity: 0 },
  over: { position: 'absolute', top: 0, left: 0, right: 0 },
});
