import { usePreventRemove } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { leave } from './leave';

/**
 * Asks before losing what was typed. While `busy`, going back does nothing: the screen leaves by
 * itself once saved, and must not close the one below too. Returns how to leave without a question.
 */
export function useLeaveGuard(edited: boolean, busy: boolean): () => void {
  const [leaving, setLeaving] = useState(false);
  const allowLeaving = usePreventRemove((edited || busy) && !leaving, ({ repeat }) => {
    if (busy) return;
    Alert.alert('Abandonner les modifications ?', undefined, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Abandonner',
        style: 'destructive',
        onPress: () => {
          setLeaving(true);
          repeat();
        },
      },
    ]);
  });

  return () => {
    setLeaving(true);
    allowLeaving();
    leave();
  };
}
