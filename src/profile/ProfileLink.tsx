import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from '../shared/theme';

/** A head and shoulders, on the right of its container. */
export function ProfileLink() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Profil"
      onPress={() => router.navigate('/profil')}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
    >
      <View style={styles.head} />
      <View style={styles.shoulders} />
    </Pressable>
  );
}

const line = { borderColor: colors.ink, borderWidth: 1.5 } as const;

const styles = StyleSheet.create({
  // The drawing is against the right edge of the target, in line with the content below.
  link: { width: 44, height: 44, marginLeft: 'auto', paddingLeft: 24, alignItems: 'center', justifyContent: 'center', gap: 2 },
  pressed: { opacity: 0.6 },
  head: { ...line, width: 9, height: 9, borderRadius: 4.5 },
  shoulders: { ...line, width: 18, height: 9, borderTopLeftRadius: 9, borderTopRightRadius: 9 },
});
