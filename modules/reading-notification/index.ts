import { type NativeModule, requireOptionalNativeModule } from 'expo';

export type ReadingSession = {
  title: string;
  startedAtMs: number;
  /** Time already read when `show` is called. */
  elapsedMs: number;
  running: boolean;
};

/**
 * A button pressed on the notification, and when, in milliseconds. On a locked phone, `finish`
 * carries the time it was unlocked: Android waits for it.
 */
export type ReadingAction = { action: 'pause' | 'resume' | 'finish'; at: number };

/** What the Kotlin side offers. */
declare class ReadingNotificationModule extends NativeModule<{
  onAction: () => void;
  onLockChange: (change: { locked: boolean }) => void;
}> {
  show(session: ReadingSession): void;
  hide(): void;
  /** Returns the buttons pressed since the last call, and forgets them. */
  takePendingActions(): ReadingAction[];
  requestPermission(): Promise<boolean>;
  /** Keeps the app visible over the lock screen, or not. */
  showOverLock(enabled: boolean): void;
  /** Asks to unlock the phone. False when the reader gives up. */
  unlock(): Promise<boolean>;
}

/** Null where the module does not exist: Expo Go, iPhone, tests. */
export default requireOptionalNativeModule<ReadingNotificationModule>('ReadingNotification');
