import { useEffect } from 'react';
import { AppState } from 'react-native';
import { hasLockScreen, onLockScreenAction } from './lockScreen';

/**
 * Reads the buttons pressed on the notification: at once while the app runs, and on each return,
 * which also brings back a notification swiped away. The launch is the first `reload` of the
 * provider. Without the module, nothing is listened to.
 */
export function useLockScreen(reload: () => Promise<void>): void {
  useEffect(() => {
    if (!hasLockScreen) return;
    const stopListening = onLockScreenAction(() => void reload());
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void reload();
    });
    return () => {
      stopListening();
      subscription.remove();
    };
  }, [reload]);
}
