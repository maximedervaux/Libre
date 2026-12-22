import { StyleSheet } from 'react-native';
import Animated, {
  Extrapolation, interpolate, type SharedValue, useAnimatedStyle, useDerivedValue,
} from 'react-native-reanimated';
import { Book3D } from '../book3d/Book3D';
import { type Box, swing } from './layout';
import { type BookPose, FINISHES, type Look } from './poses';

type Props = {
  pose: SharedValue<BookPose>;
  look: Look;
  fade: SharedValue<number>;
  scroll: SharedValue<number>;
  /** Where the pager stops, and where the book stands, for each page. */
  offsets: number[];
  boxes: Box[];
  width: number;
  reduced: boolean;
};

/** The one « Libre » the five pages share. It stays on screen while the pages slide behind it. */
export function OnboardingBook({ pose, look, fade, scroll, offsets, boxes, width, reduced }: Props) {
  // Drawn at its largest size, then scaled down for each page.
  const height = Math.max(...boxes.map((box) => box.height));
  const centers = boxes.map((box) => box.center);
  const sizes = boxes.map((box) => box.height);

  const angle = useDerivedValue(
    () => pose.get().turn - (reduced ? 0 : swing(scroll.get(), width)),
  );
  const open = useDerivedValue(() => pose.get().open);
  const ribbon = useDerivedValue(() => pose.get().ribbon);
  const place = useAnimatedStyle(() => {
    const { x, y, scale, opacity } = pose.get();
    const center = interpolate(scroll.get(), offsets, centers, Extrapolation.CLAMP);
    const size = interpolate(scroll.get(), offsets, sizes, Extrapolation.CLAMP);
    return {
      opacity: opacity * fade.get(),
      transform: [
        { translateX: x * size },
        { translateY: center + y * size - height / 2 },
        { scale: (size / height) * scale },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.book, place]}
    >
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
  book: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' },
});
