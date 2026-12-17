import Feather from '@expo/vector-icons/Feather';
import { View } from 'react-native';
import { colors } from '../theme';

/** The icons of the app: the only file that knows the icon library. */
export type IconName =
  | 'home' | 'book-open' | 'bar-chart-2' | 'user' | 'share'
  | 'edit-2' | 'trash-2' | 'play' | 'pause' | 'square' | 'x' | 'plus';

type Props = { name: IconName; color?: string; size?: number };

/**
 * Decorative: what it means is said by the label of its button. In a box of its own size, so that
 * nothing moves when the icon font arrives.
 */
export function Icon({ name, color = colors.ink, size = 22 }: Props) {
  return (
    <View style={{ width: size, height: size }}>
      <Feather
        name={name}
        color={color}
        size={size}
        allowFontScaling={false}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
    </View>
  );
}
