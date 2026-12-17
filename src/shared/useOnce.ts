import { useRef, useState } from 'react';

/**
 * For an action that ends by leaving the screen: runs it once, and again only if it failed.
 * The state alone comes too late: two quick taps can both run before the next render.
 */
export function useOnce() {
  const locked = useRef(false);
  const [busy, setBusy] = useState(false);

  async function once(action: () => Promise<void>, onFailure: () => void) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      await action();
    } catch {
      locked.current = false;
      setBusy(false);
      onFailure();
    }
  }

  return { busy, once };
}
