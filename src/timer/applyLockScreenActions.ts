import type { ReadingAction } from '../../modules/reading-notification';
import type { Db } from '../shared/db';
import { getSetting, setSetting } from '../shared/settings';
import { inTransaction } from '../shared/transaction';
import { getTimer, pauseTimer, resumeTimer } from './timer';

const keyOf = ({ action, at }: ReadingAction) => `${action}:${at}`;

/**
 * Applies the buttons pressed on the notification, each at the time of its press, all or none.
 * They keep the order of the queue, never sorted: a clock moved back would mix them up. Ignored:
 * a press without a session, or from before it, and one already applied (a full disk may keep the
 * phone from forgetting a queue it gave).
 *
 * Returns the `startedAt` of the session to end when « Terminer » has the last word: a later
 * « Reprendre » means the reader went on.
 */
export async function applyLockScreenActions(
  db: Db, actions: ReadingAction[],
): Promise<string | null> {
  if (actions.length === 0) return null;
  let finishing: string | null = null;
  await inTransaction(db, async () => {
    const applied = ((await getSetting(db, 'lockScreenPresses')) ?? '').split(',');
    for (const press of actions) {
      if (applied.includes(keyOf(press))) continue;
      const timer = await getTimer(db);
      if (!timer || press.at < Date.parse(timer.startedAt)) continue;
      if (press.action === 'resume') {
        await resumeTimer(db, new Date(press.at));
        finishing = null;
      } else {
        await pauseTimer(db, new Date(press.at));
        if (press.action === 'finish') finishing = timer.startedAt;
      }
    }
    await setSetting(db, 'lockScreenPresses', actions.map(keyOf).join(','));
  });
  return finishing;
}
