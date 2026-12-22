import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { Button } from '../shared/ui/Button';
import { Card } from '../shared/ui/Card';
import { TimerControls } from './TimerControls';
import { useTimer } from './TimerProvider';

type Props = {
  bookId: string;
  /** Already on a coloured card: the controls without a card of their own. */
  inCard?: boolean;
};

/** "Lire", or the timer once this book is being read. */
export function BookTimer({ bookId, inCard }: Props) {
  const { timer } = useTimer();
  if (timer?.bookId !== bookId) return <ReadButton bookId={bookId} />;
  if (inCard) return <TimerControls timer={timer} />;
  return (
    <Card tone="peach">
      <TimerControls timer={timer} />
    </Card>
  );
}

function ReadButton({ bookId }: { bookId: string }) {
  const { timer, start } = useTimer();
  const [starting, setStarting] = useState(false);

  async function read() {
    if (timer) {
      const other = timer.bookId;
      Alert.alert('Une lecture est déjà en cours.', undefined, [
        { text: 'Fermer', style: 'cancel' },
        {
          text: 'Voir cette lecture',
          onPress: () => router.push({ pathname: '/livre/[id]', params: { id: other } }),
        },
      ]);
      return;
    }
    setStarting(true);
    try {
      await start(bookId);
    } catch {
      Alert.alert('Le minuteur n’a pas pu démarrer.');
    }
    setStarting(false);
  }

  return (
    <Button label="Lire" tone="filled" icon="play" disabled={starting} onPress={() => void read()} />
  );
}
