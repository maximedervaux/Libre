import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { colors } from '../../shared/theme';
import { CLOSE, part, settle } from '../timing';
import { timeOf } from '../useDemo';
import type { DemoProps } from './types';

/** The shelf: a line drawn from the middle when the book lands on it. */
export function Close({ demo, index, box, width }: DemoProps) {
  const length = Math.min(box.height * 1.5, width - 32);
  const draw = useAnimatedStyle(() => {
    const drawn = settle(part(timeOf(demo, index), CLOSE.ground, CLOSE.ground + 400));
    return { opacity: drawn > 0 ? 1 : 0, transform: [{ scaleX: drawn }] };
  });
  return (
    <Animated.View
      style={[
        styles.shelf,
        { width: length, left: (width - length) / 2, top: box.center + box.height * 0.51 },
        draw,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  shelf: { position: 'absolute', height: 2, borderRadius: 1, backgroundColor: colors.ink },
});
