import { useFocusEffect } from 'expo-router';
import { useFinish } from '../book3d/FinishProvider';
import { listCurrentBooks } from '../home/activity';
import { FinishPicker } from '../profile/FinishPicker';
import type { Db } from '../shared/db';
import { Screen } from '../shared/ui/Screen';
import { useQuery } from '../shared/useQuery';

const loadPreview = async (db: Db) => (await listCurrentBooks(db))[0]?.book ?? null;

export default function Finishes() {
  const { data: book } = useQuery(loadPreview);
  // Opened by a link, it does not go through the profile, which reads what is unlocked.
  useFocusEffect(useFinish().reload);
  return (
    <Screen scroll belowHeader>
      {book !== undefined && <FinishPicker book={book} />}
    </Screen>
  );
}
