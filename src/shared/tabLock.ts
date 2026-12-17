import { createContext, use, useEffect } from 'react';
import { BackHandler } from 'react-native';

const SetTabsLocked = createContext<(locked: boolean) => void>(() => undefined);

/** Given by the tabs layout, which disables its tab bar while locked. */
export const TabLockProvider = SetTabsLocked.Provider;

/**
 * While `locked`, no tab can be left: the tab bar is disabled and the back button of Android, which
 * would switch to the first tab, does nothing.
 */
export function useTabLock(locked: boolean) {
  const setLocked = use(SetTabsLocked);
  useEffect(() => {
    if (!locked) return;
    setLocked(true);
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => {
      setLocked(false);
      subscription.remove();
    };
  }, [locked, setLocked]);
}
