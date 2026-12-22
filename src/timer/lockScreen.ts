import readingNotification, {
  type ReadingAction, type ReadingSession,
} from '../../modules/reading-notification';

// The only door to the native module. Without it (Expo Go, iPhone), every function does nothing.

/** False in Expo Go, on iPhone and in tests: nothing to read nor to listen to. */
export const hasLockScreen = readingNotification !== null;

export function showLockScreen(session: ReadingSession): void {
  readingNotification?.show(session);
}

export function hideLockScreen(): void {
  readingNotification?.hide();
}

/** The buttons pressed since the last call, oldest first. */
export function takeLockScreenActions(): ReadingAction[] {
  return readingNotification?.takePendingActions() ?? [];
}

/** False without the module: there is nothing to allow. */
export async function requestLockScreenPermission(): Promise<boolean> {
  return (await readingNotification?.requestPermission()) ?? false;
}

/** Tells that a button was pressed while the app runs. Returns the function that stops listening. */
export function onLockScreenAction(listener: () => void): () => void {
  const subscription = readingNotification?.addListener('onAction', listener);
  return () => subscription?.remove();
}

/** While true, the app stays visible over the lock screen: see `LockedSession`. */
export function showOverLock(enabled: boolean): void {
  readingNotification?.showOverLock(enabled);
}

/** Asks for the code or the finger. False when the reader gives up. */
export async function unlockPhone(): Promise<boolean> {
  return (await readingNotification?.unlock()) ?? false;
}

/** Tells when the phone is locked or unlocked, during a session. Returns how to stop listening. */
export function onLockChange(listener: (locked: boolean) => void): () => void {
  const subscription = readingNotification?.addListener('onLockChange', ({ locked }) =>
    listener(locked),
  );
  return () => subscription?.remove();
}
