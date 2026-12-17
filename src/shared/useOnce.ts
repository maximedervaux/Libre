import { useState } from 'react';

/** Not a state: two quick taps can both run before the next render. */
export function createOnce(onBusy: (busy: boolean) => void) {
  let locked = false;
  return async function once(action: () => Promise<void>, onFailure: () => void) {
    if (locked) return;
    locked = true;
    onBusy(true);
    try {
      await action();
    } catch {
      locked = false;
      onBusy(false);
      onFailure();
    }
  };
}

/** For an action that ends by leaving the screen: runs it once, and again only if it failed. */
export function useOnce() {
  const [busy, setBusy] = useState(false);
  const [once] = useState(() => createOnce(setBusy));
  return { busy, once };
}
