import { StyleSheet } from 'react-native';
import { formatMinutes } from '../shared/dates';
import { colors } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Sheet } from '../shared/ui/Sheet';
import { Hero, Label, Title } from '../shared/ui/Text';
import { BookRecap } from './BookRecap';
import type { Recap } from './recap';

type Props = { title: string; recap: Recap; visible: boolean; onClose: () => void };

/** Right after a book is finished, the way an achievement is celebrated. */
export function RecapSheet({ title, recap, visible, onClose }: Props) {
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      actions={<Button label="Compris" tone="filled" onPress={onClose} />}
    >
      {/* Muted is too pale on a colour: the label is ink. */}
      <Label accessibilityRole="header" style={styles.ink}>Livre terminé</Label>
      <Title accessibilityRole="header">{title}</Title>
      <Hero
        numberOfLines={1}
        adjustsFontSizeToFit
        accessibilityLabel={`${formatMinutes(recap.total)} de lecture`}
      >
        {formatMinutes(recap.total)}
      </Hero>
      <BookRecap recap={recap} ink />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  ink: { color: colors.ink },
});
