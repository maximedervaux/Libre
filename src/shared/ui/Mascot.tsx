import { Image } from 'react-native';
import corgi from '../../../assets/mascotte.png';

/** Those of the image: 359 × 400. */
const RATIO = 359 / 400;

/** The corgi of the app's icon. Decorative: the text beside it says everything. */
export function Mascot({ height = 112 }: { height?: number }) {
  return (
    <Image
      source={corgi}
      fadeDuration={0}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={{ height, width: height * RATIO }}
    />
  );
}
