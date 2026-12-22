import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { progressColors, space } from '../shared/theme';
import { Muted } from '../shared/ui/Text';
import { type ProgressMode, progressView, type ReadingProgress } from './progress';
import { useProgressMode } from './useProgressMode';

type Props = {
  progress: ReadingProgress | null;
  /**
   * Inside a card that is one button: what a short press on the card does. The card then speaks
   * for the progress, and carries `accessibility` from `useProgressMode`.
   */
  onPress?: () => void;
};

/** A thin bar and « Page 142 sur 380 » or « 37 % »: a long press goes from one to the other. */
export function ProgressBar({ progress, onPress }: Props) {
  const { mode, toggle, accessibility } = useProgressMode();
  const view = progressView(progress);
  if (view === null) return null;
  const { inPages, inPercent, ratio, spoken } = view;
  const spokenByCard = onPress !== undefined;
  return (
    <Pressable
      {...(spokenByCard ? undefined : accessibility)}
      accessible={!spokenByCard}
      importantForAccessibility={spokenByCard ? 'no-hide-descendants' : 'auto'}
      accessibilityLabel={spokenByCard ? undefined : spoken}
      // Android would offer a double tap: alone, it does nothing. In a card, the card has it.
      focusable={false}
      onPress={onPress}
      onLongPress={toggle}
      style={({ pressed }) => [styles.progress, pressed && styles.pressed]}
    >
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${ratio * 100}%` }]} />
      </View>
      {mode === null ? (
        // Keeps the place of the text: showing the pages could be wrong.
        <Muted style={styles.hidden}>{inPages}</Muted>
      ) : (
        <Texts mode={mode} inPages={inPages} inPercent={inPercent} />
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
  // Outlined, like the bar of the achievements: its end shows even when it is nearly empty.
  track: {
    height: 8,
    borderWidth: 1,
    borderColor: progressColors.outline,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: progressColors.fill },
  text: { color: progressColors.text },
  hidden: { opacity: 0 },
  over: { position: 'absolute', top: 0, left: 0, right: 0 },
});
