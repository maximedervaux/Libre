import { StyleSheet, View } from 'react-native';
import { colors, space } from '../shared/theme';
import { Body } from '../shared/ui/Text';
import { periodLabel, type Recap, sessionsLabel } from './recap';
import { YearGrid } from './YearGrid';

type Props = { recap: Recap; /** On a colour, the grey is too pale. */ ink?: boolean };

/** Sessions, average, period, and the twelve months up to the end: the grid of the Profile. */
export function BookRecap({ recap, ink = false }: Props) {
  const text = ink ? styles.ink : undefined;
  return (
    <View style={styles.recap}>
      <Body style={text}>{sessionsLabel(recap)}</Body>
      <Body style={text}>{periodLabel(recap)}</Body>
      <YearGrid minutes={recap.minutes} today={recap.to} />
    </View>
  );
}

const styles = StyleSheet.create({
  recap: { gap: space.s },
  ink: { color: colors.ink },
});
