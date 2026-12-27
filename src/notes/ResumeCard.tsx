import { Pressable, StyleSheet, View } from 'react-native';
import { colors, space } from '../shared/theme';
import { Card } from '../shared/ui/Card';
import { Icon } from '../shared/ui/Icon';
import { Label, Title } from '../shared/ui/Text';

/** `place` as shown: « Page 142 ». */
type Props = { place: string; disabled: boolean; onPress: () => void };

/** The main action of a book already begun: the page, and one press to read on from it. */
export function ResumeCard({ place, disabled, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Lance le minuteur"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <Card tone="butter">
        <View style={styles.resume}>
          <View style={styles.place}>
            {/* Muted is too pale on a colour: the label is ink, like the rest. */}
            <Label style={styles.label}>Reprendre</Label>
            <Title>{place}</Title>
          </View>
          <View style={styles.play}>
            <Icon name="play" color={colors.paper} size={22} />
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.ink },
  pressed: { opacity: 0.6 },
  resume: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  place: { flex: 1, gap: space.s },
  // Drawn like the round buttons: the whole card is the button.
  play: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
  },
});
