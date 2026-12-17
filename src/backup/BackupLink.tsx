import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from '../shared/theme';

/** An arrow going into a tray, on the right of its container. */
export function BackupLink() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Sauvegarde"
      onPress={() => router.navigate('/sauvegarde')}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
    >
      <View style={styles.stem} />
      <View style={styles.head} />
      <View style={styles.tray} />
    </Pressable>
  );
}

const line = { borderColor: colors.ink, borderBottomWidth: 1.5, borderRightWidth: 1.5 } as const;

const styles = StyleSheet.create({
  // The drawing is against the right edge of the target, in line with the content below.
  link: { width: 44, height: 44, marginLeft: 'auto', paddingLeft: 24, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  stem: { width: 1.5, height: 12, backgroundColor: colors.ink },
  head: { ...line, width: 8, height: 8, marginTop: -8, transform: [{ rotate: '45deg' }] },
  tray: { ...line, width: 20, height: 7, marginTop: -1, borderLeftWidth: 1.5 },
});
