import { useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedReaction, useAnimatedStyle, useDerivedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Book3D } from '../../book3d/Book3D';
import type { Box } from '../layout';
import { type BookPose, FINISHES, type Look, wornBy } from '../poses';
import { type Demo, timeOf } from '../useDemo';

type Props = {
  demo: Demo;
  index: number;
  /** A worklet: the book at an instant of the demo. */
  poseOf: (t: number) => BookPose;
  box: Box;
};

/** « Libre » in 3D. It belongs to its page and moves with it: no other page ever shows it. */
export function DemoBook({ demo, index, poseOf, box: { center, height } }: Props) {
  const [look, setLook] = useState<Look>('bare');
  const pose = useDerivedValue(() => poseOf(timeOf(demo, index)));
  const angle = useDerivedValue(() => pose.get().turn);
  const open = useDerivedValue(() => pose.get().open);
  const ribbon = useDerivedValue(() => pose.get().ribbon);
  const place = useAnimatedStyle(() => {
    const { x, y, scale, opacity } = pose.get();
    return {
      opacity,
      transform: [{ translateX: x * height }, { translateY: y * height }, { scale }],
    };
  });
  useAnimatedReaction(
    () => wornBy(pose.get()),
    (next, previous) => {
      if (next !== previous) scheduleOnRN(setLook, next);
    },
  );

  return (
    <Animated.View style={[styles.book, { top: center - height / 2 }, place]}>
      <Book3D
        coverUri={null}
        title="Libre"
        author=""
        height={height}
        finish={FINISHES[look]}
        driver={{ angle, open, ribbon }}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  book: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});
