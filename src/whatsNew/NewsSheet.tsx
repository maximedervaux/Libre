import { StyleSheet, View } from 'react-native';
import { space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Mascot } from '../shared/ui/Mascot';
import { Sheet } from '../shared/ui/Sheet';
import { Body, Title } from '../shared/ui/Text';

type Props = {
  /** Kept while the sheet slides away. */
  lines: string[];
  visible: boolean;
  /** « Compris », or Android's back button. */
  onClose: () => void;
  onGone: () => void;
};

/** What an update brought, in a few lines. */
export function NewsSheet({ lines, visible, onClose, onGone }: Props) {
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      onGone={onGone}
      actions={<Button label="Compris" tone="filled" onPress={onClose} />}
    >
      <Mascot height={88} />
      <Title accessibilityRole="header">Nouveautés</Title>
      <View style={styles.lines}>
        {lines.map((line) => <Body key={line}>{line}</Body>)}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  lines: { gap: space.s },
});
