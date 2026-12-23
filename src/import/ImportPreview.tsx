import { StyleSheet, View } from 'react-native';
import { space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Card } from '../shared/ui/Card';
import { Body, Title } from '../shared/ui/Text';
import type { Summary } from './summary';

type Props = { summary: Summary; busy: boolean; onAdd: () => void; onCancel: () => void };

/** What will be added, what will not, and what leaves the phone, before anything is written. */
export function ImportPreview({ summary: { title, lines, action }, busy, onAdd, onCancel }: Props) {
  return (
    <View style={styles.preview}>
      <Title accessibilityRole="header">{title}</Title>
      <Card tone="butter">
        {lines.map((line) => <Body key={line}>{line}</Body>)}
      </Card>
      {action && (
        <>
          <Body>Les étoiles ne sont pas reprises : dans Libre, on classe.</Body>
          <Body>
            Pour trouver les couvertures, l’app enverra les ISBN, un par un, à Open Library puis à la
            BnF. Rien d’autre ne sort du téléphone.
          </Body>
          <Button label={action} tone="filled" disabled={busy} onPress={onAdd} />
        </>
      )}
      <Button label="Choisir un autre fichier" disabled={busy} onPress={onCancel} />
    </View>
  );
}

const styles = StyleSheet.create({
  preview: { gap: space.m },
});
