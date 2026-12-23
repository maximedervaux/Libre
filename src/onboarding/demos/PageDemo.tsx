import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { Arrive } from './Arrive';
import { Scan } from './Scan';
import { Shelf } from './Shelf';
import { Timer } from './Timer';
import type { DemoProps } from './types';
import { Unlock } from './Unlock';

const DEMOS = [Arrive, Scan, Timer, Unlock, Shelf];

/** The scene of page `index`, which slides with it. */
export function PageDemo(props: DemoProps) {
  const { demo, index } = props;
  // With reduced motion, a scene fades in once: never seen before its page is current.
  const fading = useAnimatedStyle(() => ({
    opacity: !demo.reduced ? 1 : demo.page.get() === index ? demo.fade.get() : 0,
  }));
  const Scene = DEMOS[index];
  if (!Scene) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, fading]}>
      <Scene {...props} />
    </Animated.View>
  );
}
