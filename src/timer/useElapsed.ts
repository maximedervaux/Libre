import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { elapsed, type Timer } from './timer';

/** In milliseconds, renewed every second: only for a component that shows nothing else. */
export function useElapsed(timer: Timer): number {
  const [now, setNow] = useState(() => new Date());
  const running = timer.runningSince !== null;

  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(new Date());
    const interval = setInterval(tick, 1000);
    // The interval sleeps while the phone is locked: catch up at once on return.
    const subscription = AppState.addEventListener('change', tick);
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [running]);

  return elapsed(timer, now);
}
