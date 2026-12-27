import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { formatMinutes } from '../shared/dates';
import { colors, space } from '../shared/theme';
import { Card } from '../shared/ui/Card';
import { Body, Hero, Label } from '../shared/ui/Text';
import { useTypeface } from '../shared/useTypeface';
import { sideBySide } from './sideBySide';

type Props = {
  totals: { minutes: number; days: number };
  finished: { year: number; total: number };
};

/** The time read and the books finished: side by side, or one under the other when room is short. */
export function TotalCards({ totals, finished }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const beside = sideBySide(width, fontScale, useTypeface());
  const card = beside && styles.half;
  return (
    <View style={[styles.cards, beside && styles.row]}>
      <Card tone="sunset" style={card}>
        {/* Muted is too pale on a colour: the label is ink, like the rest. */}
        <Label accessibilityRole="header" style={styles.label}>En tout</Label>
        <View accessible>
          <Hero numberOfLines={1} adjustsFontSizeToFit>{formatMinutes(totals.minutes)}</Hero>
          <Body>{`${totals.days} ${totals.days > 1 ? 'jours' : 'jour'} de lecture`}</Body>
        </View>
      </Card>
      <Card style={card}>
        <Label accessibilityRole="header" style={styles.label}>Livres terminés</Label>
        <View accessible>
          <Hero numberOfLines={1} adjustsFontSizeToFit>{finished.year}</Hero>
          <Body>cette année</Body>
          <Body>{finished.total} au total</Body>
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  cards: { gap: space.m },
  // Cards of a row stretch to the height of the taller one.
  row: { flexDirection: 'row' },
  half: { flex: 1 },
  label: { color: colors.ink },
});
