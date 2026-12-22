import { Stack } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import type { Db } from '../shared/db';
import { leave } from '../shared/leave';
import { Button } from '../shared/ui/Button';
import { Empty } from '../shared/ui/Empty';
import { Screen } from '../shared/ui/Screen';
import { useQuery } from '../shared/useQuery';
import { SessionForm } from '../timer/SessionForm';
import { loadSession } from '../timer/session';
import { useTimer } from '../timer/TimerProvider';

/**
 * Read from the database, not from the timer context: saving clears it before leaving. Read again
 * when the notification changed the timer, and on return from it: a session shown stays, since that
 * read may come just after the saving, while the note is not saved yet.
 */
export default function Session() {
  const { timer, latest } = useTimer();
  const shown = useRef<Awaited<ReturnType<typeof loadSession>>>(null);
  const load = useCallback(
    async (db: Db) => {
      shown.current = (await loadSession(db, await latest(), new Date())) ?? shown.current;
      return shown.current;
    },
    [latest],
  );
  const { data: session, reload } = useQuery(load);
  const seen = useRef(timer);

  useEffect(() => {
    if (timer === null || timer === seen.current) return;
    seen.current = timer;
    reload();
  }, [timer, reload]);

  return (
    <Screen scroll belowHeader>
      <Stack.Screen options={{ title: 'Fin de la lecture' }} />
      {session === null && (
        <>
          <Empty>Aucune lecture en cours.</Empty>
          <Button label="Retour" onPress={leave} />
        </>
      )}
      {session && <SessionForm {...session} />}
    </Screen>
  );
}
