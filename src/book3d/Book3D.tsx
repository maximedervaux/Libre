import { useEffect, useState } from 'react';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { BookFace } from './BookFace';
import type { Finish } from './finish';
import { useFinish } from './FinishProvider';

// Drawn in this order: the ribbon first, so that the book always hides its top, between the pages.
const FACES = ['ribbon', 'back', 'pages', 'spine', 'front'] as const;
const REST = 0.45;
const TURN = 2 * Math.PI;
const RADIANS_PER_POINT = 0.01;
const ENTRANCE = { stiffness: 60, damping: 11, mass: 1 };
// Critically damped: the book glides on its momentum, then settles without bouncing.
const SETTLE = { stiffness: 16, damping: 8, mass: 1 };
const GLIDE_SECONDS = 0.25;
const FADE = { duration: 200, reduceMotion: ReduceMotion.Never };

type Props = {
  coverUri: string | null;
  title: string;
  author: string;
  height: number;
  entrance: 'scan' | 'open';
  /** The reader's finish by default. */
  finish?: Finish;
};

export function Book3D({ coverUri, title, author, height, entrance, finish }: Props) {
  const chosen = useFinish().finish;
  const worn = finish ?? chosen;
  const reduced = useReducedMotion();
  const [ratio, setRatio] = useState<number | null>(null);
  const coverLoaded = coverUri !== null && ratio !== null;
  const width = height * (coverLoaded ? Math.min(0.85, Math.max(0.55, ratio)) : 0.66);
  const scan = entrance === 'scan';
  const angle = useSharedValue(reduced ? REST : scan ? REST - TURN : 0);
  const scale = useSharedValue(scan && !reduced ? 0.6 : 1);
  const opacity = useSharedValue(reduced ? 0 : 1);

  useEffect(() => {
    angle.set(withSpring(REST, ENTRANCE));
    scale.set(withSpring(1, ENTRANCE));
    opacity.set(withTiming(1, FADE));
  }, [angle, scale, opacity]);

  const pan = usePanGesture({
    activeOffsetX: [-10, 10],
    failOffsetY: [-10, 10],
    onUpdate: ({ changeX }) => {
      'worklet';
      angle.set(angle.get() + changeX * RADIANS_PER_POINT);
    },
    onDeactivate: ({ velocityX }) => {
      'worklet';
      if (reduced) {
        angle.set(REST);
        opacity.set(0);
        opacity.set(withTiming(1, FADE));
        return;
      }
      const velocity = velocityX * RADIANS_PER_POINT;
      const landing = angle.get() + velocity * GLIDE_SECONDS;
      const turns = Math.round((landing - REST) / TURN);
      angle.set(withSpring(REST + turns * TURN, { ...SETTLE, velocity }));
    },
  });
  const entering = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ scale: scale.get() }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Couverture de ${title}`}
        style={[{ width, height }, entering]}
      >
        {FACES.filter((face) => face !== 'ribbon' || worn.ribbon !== 'none').map((face) => (
          <BookFace
            key={face}
            {...{ face, angle, width, height, coverUri, coverLoaded, title, author }}
            finish={worn}
            thickness={height * 0.15}
            onRatio={setRatio}
          />
        ))}
      </Animated.View>
    </GestureDetector>
  );
}
