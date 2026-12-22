import { StyleSheet } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { bookBox, type Stage, stripHeight } from '../layout';
import type { Demo } from '../useDemo';
import { Arrive } from './Arrive';
import { Close } from './Close';
import { Scan } from './Scan';
import { Timer } from './Timer';
import { Unlock } from './Unlock';

const DEMOS = [Arrive, Scan, Timer, Unlock, Close];

type Props = {
  demo: Demo;
  fade: SharedValue<number>;
  reduced: boolean;
  index: number;
  stage: Stage;
  width: number;
};

/** What surrounds the book on page `index`. It slides with its page; the book does not. */
export function PageDemo({ demo, fade, reduced, index, stage, width }: Props) {
  // With reduced motion, a scene fades in once, with the book: never seen before its page is current.
  const fading = useAnimatedStyle(() => ({
    opacity: !reduced ? 1 : demo.page.get() === index ? fade.get() : 0,
  }));
  const Scene = DEMOS[index];
  if (!Scene) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, fading]}>
      <Scene
        demo={demo}
        index={index}
        box={bookBox({ ...stage, y: 0 }, index, width)}
        strip={stripHeight(index, stage.height)}
        width={width}
      />
    </Animated.View>
  );
}
