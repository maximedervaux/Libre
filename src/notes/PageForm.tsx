import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Keyboard } from 'react-native';
import { Button } from '../shared/ui/Button';
import { useLeaveGuard } from '../shared/useLeaveGuard';
import { useOnce } from '../shared/useOnce';
import { PageField } from './PageField';
import { INVALID_PAGE, parsePage, setCurrentPage } from './progress';

export function PageForm({ bookId, currentPage }: { bookId: string; currentPage: number | null }) {
  const db = useSQLiteContext();
  const [typed, setTyped] = useState(String(currentPage ?? ''));
  const [problem, setProblem] = useState<string | null>(null);
  const { busy, once } = useOnce();
  // One number is quickly typed again: leaving asks nothing, except while saving.
  const leaveNow = useLeaveGuard(false, busy);

  function save() {
    const page = parsePage(typed);
    setProblem(page === undefined ? INVALID_PAGE : null);
    Keyboard.dismiss(); // it could hide the message
    if (page === undefined) return;
    void once(
      async () => {
        await setCurrentPage(db, bookId, page, new Date());
        leaveNow();
      },
      () => setProblem('La page n’a pas pu être enregistrée.'),
    );
  }

  return (
    <>
      <PageField value={typed} onChange={setTyped} onSubmit={save} problem={problem} autoFocus />
      <Button label="Enregistrer" tone="filled" disabled={busy} onPress={save} />
    </>
  );
}
