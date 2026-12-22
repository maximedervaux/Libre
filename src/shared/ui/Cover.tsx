import { Image, StyleSheet, View } from 'react-native';
import { coverUri } from '../../books/coverFiles';
import { colors } from '../theme';
import { Body } from './Text';

type Props = { name: string | null; title: string; width: number };

/** Decorative: the title is always written next to it. */
export function Cover({ name, title, width }: Props) {
  const size = { width, height: width * 1.5 };
  if (name !== null) {
    return <Image source={{ uri: coverUri(name) }} resizeMethod="resize" style={size} />;
  }
  const fontSize = Math.max(8, width / 8);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.frame, size, { padding: width / 12 }]}
    >
      <Body
        allowFontScaling={false}
        numberOfLines={5}
        style={{ fontSize, lineHeight: fontSize * 1.25 }}
      >
        {title}
      </Body>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { borderWidth: 1, borderColor: colors.rule, justifyContent: 'center' },
});
