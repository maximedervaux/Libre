import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { useTimer } from './TimerProvider';

/** Starts the timer on a book. With another book being read, offers to see it instead. */
export function useStartReading(bookId: string): { starting: boolean; read: () => void } {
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

  return { starting, read: () => void read() };
}
