import type { ReadingAction } from '../../modules/reading-notification';
import { getBook } from '../books/books';
import type { Db } from '../shared/db';
import { getSetting, setSetting } from '../shared/settings';
import { applyLockScreenActions } from './applyLockScreenActions';
import {
  hasLockScreen, hideLockScreen, requestLockScreenPermission, showLockScreen, takeLockScreenActions,
} from './lockScreen';
import { elapsed, type Timer } from './timer';

/** Taken from the phone, which forgot them, and not in the database yet. Outlives the provider. */
let waiting: ReadingAction[] = [];

/**
 * Brings the buttons pressed on the notification into the database. After a failure they wait
 * here for the next call. `finishing`: see `applyLockScreenActions`.
 */
export async function applyPresses(
  db: Db,
): Promise<{ applied: boolean; finishing: string | null }> {
  waiting = [...waiting, ...takeLockScreenActions()];
  const presses = waiting;
  if (presses.length === 0) return { applied: false, finishing: null };
  const finishing = await applyLockScreenActions(db, presses);
  waiting = waiting.filter((press) => !presses.includes(press));
  return { applied: true, finishing };
}

/** Shows the timer as it is in the database. A notification that fails never stops the timer. */
export async function followTimer(db: Db, timer: Timer | null): Promise<void> {
  if (!hasLockScreen) return;
  try {
    const book = timer && (await getBook(db, timer.bookId));
    if (!book) {
      hideLockScreen();
      return;
    }
    showLockScreen({
      title: book.title,
      startedAtMs: Date.parse(timer.startedAt),
      elapsedMs: elapsed(timer, new Date()),
      running: timer.runningSince !== null,
    });
  } catch {
    // The timer works without it.
  }
}

/** Asks once in the life of the app. True when the notification may now be shown. */
export async function askPermissionOnce(db: Db): Promise<boolean> {
  if (!hasLockScreen || (await getSetting(db, 'notificationsAsked')) !== null) return false;
  await setSetting(db, 'notificationsAsked', '1');
  return requestLockScreenPermission();
}
