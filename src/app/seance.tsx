import { Stack } from 'expo-router';
import { getBook } from '../books/books';
import type { Db } from '../shared/db';
import { leave } from '../shared/leave';
import { Button } from '../shared/ui/Button';
import { Empty } from '../shared/ui/Empty';
import { Screen } from '../shared/ui/Screen';
import { useQuery } from '../shared/useQuery';
import { SessionForm } from '../timer/SessionForm';
import { elapsed, getTimer, sessionMinutes } from '../timer/timer';

/** Read once from the database, not from the timer context: saving clears it before leaving. */
async function loadSession(db: Db) {
  const timer = await getTimer(db);
  const book = timer && (await getBook(db, timer.bookId));
  return (
    timer &&
    book && {
      bookId: book.id,
      title: book.title,
      measured: sessionMinutes(elapsed(timer, new Date())),
      startedAt: timer.startedAt,
    }
  );
}

export default function Session() {
  const { data: session } = useQuery(loadSession);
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
