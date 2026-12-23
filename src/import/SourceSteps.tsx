import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { space } from '../shared/theme';
import { Pill } from '../shared/ui/Pill';
import { Body, Muted, Title } from '../shared/ui/Text';
import type { SourceId } from './sources';
import { GUIDES } from './steps';

/** Where the books come from, then how to get the file. The file itself tells its source. */
export function SourceSteps() {
  const [chosen, setChosen] = useState<SourceId | null>(null);
  const steps = GUIDES.find(({ id }) => id === chosen)?.steps ?? [];
  return (
    <View style={styles.guide}>
      <Title accessibilityRole="header">D’où viennent vos livres ?</Title>
      <View style={styles.sources}>
        {GUIDES.map(({ id, name }) => (
          <Pill key={id} label={name} selected={id === chosen} onPress={() => setChosen(id)} />
        ))}
      </View>
      {steps.map((step, index) => (
        <Body key={step}>{`${index + 1}. ${step}`}</Body>
      ))}
      {chosen && <Muted>N’ouvrez pas le fichier dans un tableur avant : il pourrait abîmer les ISBN.</Muted>}
    </View>
  );
}

const styles = StyleSheet.create({
  guide: { gap: space.m },
  sources: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
});
