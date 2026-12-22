import { useEffect } from 'react';
import { AppState } from 'react-native';

/** The day may have changed while the app was in the background. `reload` must be stable. */
export function useReloadOnReturn(reload: () => void) {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') reload();
    });
    return () => subscription.remove();
  }, [reload]);
}
