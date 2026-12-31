import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { BackupSection } from '../backup/BackupSection';
import { useFinish } from '../book3d/FinishProvider';
import { sendReport } from '../report/sendReport';
import { APP } from '../shared/appVersion';
import { Checkbox } from '../shared/ui/Checkbox';
import { Screen } from '../shared/ui/Screen';
import { Section } from '../shared/ui/Section';
import { SettingsRow } from '../shared/ui/SettingsRow';
import { Muted } from '../shared/ui/Text';
import { useLeaveGuard } from '../shared/useLeaveGuard';
import { useTypefaceChoice } from '../shared/useTypeface';

export default function Settings() {
  const { dyslexic, toggle: toggleFont } = useTypefaceChoice();
  // No way back, nor another screen on top, while an import replaces the data.
  const [replacing, setReplacing] = useState(false);
  useLeaveGuard(false, replacing);
  // After an import, a finish no longer unlocked goes back to the default.
  const { reload: reloadFinish } = useFinish();
  return (
    <Screen scroll belowHeader>
      <Section title="Affichage">
        <Checkbox
          label="Police adaptée à la dyslexie"
          hint="Des lettres faciles à distinguer et plus espacées, dans toute l’app."
          checked={dyslexic}
          onPress={toggleFont}
        />
      </Section>
      <Section title="Mes données">
        <BackupSection onReplacing={setReplacing} onImported={reloadFinish} />
      </Section>
      <Section title="À propos">
        <SettingsRow
          label="Revoir la présentation"
          disabled={replacing}
          onPress={() => router.push('/bienvenue')}
        />
        <SettingsRow
          label="Signaler un problème"
          hint="Ouvre un e-mail à relire, avec l’état de l’app."
          disabled={replacing}
          onPress={() => void sendReport()}
        />
      </Section>
      {APP.version !== null && <Muted style={styles.version}>{`Libre ${APP.version}`}</Muted>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  version: { textAlign: 'center' },
});
