import { router } from 'expo-router';
import { useEffect } from 'react';
import { useTimer } from './TimerProvider';

/**
 * « Terminer » on the notification opens the app: this goes to the end of session screen, once.
 * Rendered with the tabs: the navigator is mounted, and the first presentation is over.
 */
export function FinishPressed() {
  const { finishing, endOpened } = useTimer();
  useEffect(() => {
    if (finishing === null) return;
    void endOpened();
    router.navigate('/seance'); // unlike `push`, does nothing when it is already open
  }, [finishing, endOpened]);
  return null;
}
