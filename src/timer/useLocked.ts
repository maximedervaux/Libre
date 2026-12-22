import { useEffect, useState } from 'react';
import { onLockChange, showOverLock } from './lockScreen';

/** While `active`, the app stays visible over the lock screen. True while the phone is locked. */
export function useLocked(active: boolean): boolean {
  const [locked, setLocked] = useState(false);
  useEffect(() => onLockChange(setLocked), []);
  useEffect(() => {
    showOverLock(active);
    // The error screen replaces the session: the app goes back behind the lock.
    return () => showOverLock(false);
  }, [active]);
  return active && locked;
}
