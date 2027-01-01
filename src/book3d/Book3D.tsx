import { useEffect, useState } from 'react';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  ReduceMotion,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { BookFace } from './BookFace';
import { REST, TURN } from './faceTransform';
import type { Finish } from './finish';
import { useFinish } from './FinishProvider';

// Drawn in this order: the ribbon first, so that the book always hides its top, between the pages.
const FACES = ['ribbon', 'back', 'pages', 'spine', 'front'] as const;
// The first page and the back of the cover, for a book that opens. The cover stays the nearest.
const OPENING = ['ribbon', 'back', 'pages', 'spine', 'page', 'inside', 'front'] as const;
const RADIANS_PER_POINT = 0.01;
const ENTRANCE = { stiffness: 60, damping: 11, mass: 1 };
// Critically damped: the book glides on its momentum, then settles without bouncing.
const SETTLE = { stiffness: 16, damping: 8, mass: 1 };
const GLIDE_SECONDS = 0.25;
const FADE = { duration: 200, reduceMotion: ReduceMotion.Never };

/** Moves the book from outside, frame by frame, instead of its entrance and the finger. */
export type BookDriver = {
  angle: SharedValue<number>;
  /** How far the front cover is open, in radians. */
  open: SharedValue<number>;
  /** The ribbon, from tucked in the pages (0) to hanging (1). */
  ribbon: SharedValue<number>;
};

type Props = {
  coverUri: string | null;
  title: string;
  author: string;
  height: number;
  entrance?: 'scan' | 'open';
  /** The side shown at rest: the spine, or the edge of the pages, to see its finish. */
  side?: 'spine' | 'edge';
  /** The reader's finish by default. */
  finish?: Finish;
  driver?: BookDriver;
};

export function Book3D({ coverUri, title, author, height, entrance = 'open', side = 'spine', finish, driver }: Props) {
  const chosen = useFinish().finish;
  const worn = finish ?? chosen;
  const reduced = useReducedMotion();
  const [ratio, setRatio] = useState<number | null>(null);
  const coverLoaded = coverUri !== null && ratio !== null;
  const width = height * (coverLoaded ? Math.min(0.85, Math.max(0.55, ratio)) : 0.66);
  const scan = entrance === 'scan';
  const rest = side === 'edge' ? -REST : REST;
  const own = useSharedValue(reduced ? rest : scan ? rest - TURN : 0);
  const angle = driver?.angle ?? own;
  const scale = useSharedValue(scan && !reduced ? 0.6 : 1);
  const opacity = useSharedValue(reduced ? 0 : 1);

  useEffect(() => {
    own.set(withSpring(rest, ENTRANCE));
    scale.set(withSpring(1, ENTRANCE));
    opacity.set(withTiming(1, FADE));
  }, [own, scale, opacity, rest]);

  const pan = usePanGesture({
    enabled: !driver,
    activeOffsetX: [-10, 10],
    failOffsetY: [-10, 10],
    onUpdate: ({ changeX }) => {
      'worklet';
      angle.set(angle.get() + changeX * RADIANS_PER_POINT);
    },
    onDeactivate: ({ velocityX }) => {
      'worklet';
      if (reduced) {
        angle.set(rest);
        opacity.set(0);
        opacity.set(withTiming(1, FADE));
        return;
      }
      const velocity = velocityX * RADIANS_PER_POINT;
      const landing = angle.get() + velocity * GLIDE_SECONDS;
      const turns = Math.round((landing - rest) / TURN);
      angle.set(withSpring(rest + turns * TURN, { ...SETTLE, velocity }));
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
        {(driver ? OPENING : FACES).filter((face) => face !== 'ribbon' || worn.ribbon !== 'none').map((face) => (
          <BookFace
            key={face}
            {...{ face, angle, driver, width, height, coverUri, coverLoaded, title, author }}
            finish={worn}
            thickness={height * 0.15}
            onRatio={setRatio}
          />
        ))}
      </Animated.View>
    </GestureDetector>
  );
}
