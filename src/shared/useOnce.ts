import { useState } from 'react';

/** Not a state: two quick taps can both run before the next render. */
export function createOnce(onBusy: (busy: boolean) => void, reusable = false) {
  let locked = false;
  function unlock() {
    locked = false;
    onBusy(false);
  }
  return async function once(action: () => Promise<void>, onFailure: (reason: unknown) => void) {
    if (locked) return;
    locked = true;
    onBusy(true);
    try {
      await action();
      if (reusable) unlock();
    } catch (reason) {
      unlock();
      onFailure(reason);
    }
  };
}

/**
 * For an action that ends by leaving the screen: runs it once, and again only if it failed.
 * `reusable` is for a screen that stays: the action can run again once finished.
 */
export function useOnce(reusable = false) {
  const [busy, setBusy] = useState(false);
  const [once] = useState(() => createOnce(setBusy, reusable));
  return { busy, once };
}
