import { Pressable, StyleSheet } from 'react-native';
import { Body } from './Text';

type Props = {
  label: string;
  /** When the label alone says too little out of its section. */
  accessibilityLabel?: string;
  onPress: () => void;
};

/** A text link at the end of a section title line, for `Section`'s `action`. */
export function SectionLink({ label, accessibilityLabel, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
    >
      <Body style={styles.text}>{label}</Body>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Grows with the text at 200 %, wraps rather than overflowing the title line.
  link: { minHeight: 44, minWidth: 44, justifyContent: 'center', flexShrink: 1, alignItems: 'flex-end' },
  text: { textDecorationLine: 'underline', textAlign: 'right' },
  pressed: { opacity: 0.6 },
});
