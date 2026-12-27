import { File } from 'expo-file-system';
import { router, useNavigation } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { AccessibilityInfo, Alert } from 'react-native';
import { markAllCelebrated } from '../achievements/celebrate';
import { reloadCovers } from '../books/reloadCovers';
import { importBooks, newBooks } from '../import/importBooks';
import { ImportPreview } from '../import/ImportPreview';
import type { ImportedBook } from '../import/library';
import { readImportFile } from '../import/readFile';
import { SourceSteps } from '../import/SourceSteps';
import { doneMessage, summarize, type Summary } from '../import/summary';
import { Button } from '../shared/ui/Button';
import { Screen } from '../shared/ui/Screen';
import { Body, Muted, Title } from '../shared/ui/Text';
import { useLeaveGuard } from '../shared/useLeaveGuard';
import { useOnce } from '../shared/useOnce';

/** Thousands of books with their reviews are far below: a video must not fill the memory. */
const MAX_BYTES = 20_000_000;

type Step =
  | { kind: 'choose' }
  | { kind: 'preview'; books: ImportedBook[]; summary: Summary }
  | { kind: 'done'; added: number };

export default function ImportBooks() {
  const db = useSQLiteContext();
  const navigation = useNavigation();
  const { busy, once } = useOnce(true);
  const [step, setStep] = useState<Step>({ kind: 'choose' });
  const [adding, setAdding] = useState(false);
  useLeaveGuard(false, adding);

  async function choose() {
    // Without a type: Android often gives a CSV another one, and would grey the file out.
    const picked = await File.pickFileAsync();
    if (picked.canceled) return;
    const now = new Date();
    // Android gives 0 when the app that holds the file does not say its size, and the other ways to
    // read rely on that same size: the file is then read whole, and a binary one refused at once.
    const tooLarge = picked.result.size > MAX_BYTES;
    // Bytes, not text: Babelio does not write UTF-8.
    const file = readImportFile(tooLarge ? new Uint8Array() : await picked.result.bytes(), now);
    if (!navigation.isFocused()) return; // left in the meantime
    if ('problem' in file) {
      Alert.alert(file.problem, file.advice);
      return;
    }
    const books = await newBooks(db, file.books);
    if (!navigation.isFocused()) return;
    const summary = summarize(file, books);
    setStep({ kind: 'preview', books, summary });
    AccessibilityInfo.announceForAccessibility(summary.title);
  }

  async function add(books: ImportedBook[]) {
    setAdding(true);
    try {
      const added = await importBooks(db, books);
      // Before the home screen can see them. The books are in: a failure only means one more sheet.
      await markAllCelebrated(db, new Date()).catch(() => undefined);
      setStep({ kind: 'done', added });
      AccessibilityInfo.announceForAccessibility(doneMessage(added));
    } finally {
      setAdding(false);
    }
    void reloadCovers(db);
  }

  // A key for each step: it opens at its top, not where the previous one was scrolled.
  if (step.kind === 'done') {
    return (
      <Screen key="done" scroll belowHeader>
        <Title accessibilityRole="header">{doneMessage(step.added)}</Title>
        <Body>Les couvertures arrivent peu à peu. Les livres terminés se classent quand vous voulez.</Body>
        <Button
          label="Voir ma bibliothèque"
          tone="filled"
          onPress={() => router.dismissTo('/bibliotheque')}
        />
      </Screen>
    );
  }
  if (step.kind === 'preview') {
    const { books, summary } = step;
    return (
      <Screen key="preview" scroll belowHeader>
        <ImportPreview
          summary={summary}
          busy={busy}
          onAdd={() =>
            void once(() => add(books), () =>
              Alert.alert('L’import a échoué.', 'Vos données n’ont pas changé.'),
            )
          }
          onCancel={() => setStep({ kind: 'choose' })}
        />
      </Screen>
    );
  }
  return (
    <Screen key="choose" scroll belowHeader>
      <SourceSteps />
      <Button
        label={busy ? 'Lecture du fichier…' : 'Choisir le fichier'}
        tone="filled"
        disabled={busy}
        onPress={() =>
          void once(choose, () => {
            if (navigation.isFocused()) Alert.alert('Ce fichier n’a pas pu être lu.', 'Réessayez.');
          })
        }
      />
      <Muted>
        Pas encore votre fichier ? Revenez quand vous voulez : Réglages, « Importer depuis une autre app ».
      </Muted>
    </Screen>
  );
}
