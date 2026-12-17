import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Book3D } from '../book3d/Book3D';
import { Halo } from '../book3d/Halo';
import { Button } from '../shared/ui/Button';
import { Screen } from '../shared/ui/Screen';

const COVER = 'https://covers.openlibrary.org/b/isbn/9782070612758-L.jpg';

type Run = { id: number; entrance: 'scan' | 'open' };

// Écran d'essai temporaire, supprimé en Task 6.
export default function Demo() {
  const [run, setRun] = useState<Run>({ id: 0, entrance: 'open' });
  return (
    <Screen scroll>
      <Button label="Scan" onPress={() => setRun(({ id }) => ({ id: id + 1, entrance: 'scan' }))} />
      <Button label="Ouverture" onPress={() => setRun(({ id }) => ({ id: id + 1, entrance: 'open' }))} />
      {[COVER, null].map((coverUri) => (
        <View key={coverUri} style={styles.stage}>
          <Halo coverUri={coverUri} size={380} />
          <Book3D
            key={run.id}
            coverUri={coverUri}
            title="Le Petit Prince"
            author="Antoine de Saint-Exupéry"
            height={240}
            entrance={run.entrance}
          />
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: { height: 380, alignItems: 'center', justifyContent: 'center' },
});
