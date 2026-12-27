import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';

/** The icons of the app: the only file that knows the icon library. */
export type IconName =
  | 'home' | 'book-open' | 'bar-chart-2' | 'user'
  | 'edit-2' | 'trash-2' | 'play' | 'pause' | 'square' | 'x' | 'plus' | 'camera' | 'check'
  | 'lock' | 'settings' | 'chevron-right';

type Props = { name: IconName; color?: string; size?: number };

/**
 * Decorative: what it means is said by the label of its button. In a box of its own size, so that
 * nothing moves when the icon font arrives.
 */
export function Icon({ name, color = colors.ink, size = 22 }: Props) {
  return (
    <View style={[styles.box, { width: size, height: size }]}>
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

const styles = StyleSheet.create({
  // Android gives the glyph a text box taller than the icon: centred, it overflows evenly.
  box: { alignItems: 'center', justifyContent: 'center' },
});
