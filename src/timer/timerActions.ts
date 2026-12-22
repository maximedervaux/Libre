import type { Db } from '../shared/db';
import { createQueue } from '../shared/transaction';
import { applyPresses, askPermissionOnce, followTimer } from './lockScreenSession';
import {
  discardTimer, finishTimer, getTimer, pauseTimer, resumeTimer, startTimer, type Timer,
} from './timer';

/** An action rejects when it fails: its caller tells the reader. `reload` never rejects. */
export type TimerActions = {
  start: (bookId: string) => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  finish: (minutes: number) => Promise<void>;
  /** Only the timer started at `startedAt`, the one the reader saw. */
  discard: (startedAt: string) => Promise<void>;
  /** For a change made elsewhere: book renamed or deleted, backup restored, notification. */
  reload: () => Promise<void>;
  /** The timer in the database, buttons of the notification included. A screen reads it here. */
  latest: () => Promise<Timer | null>;
  /** The end of session screen asked by `finishing` is open. */
  endOpened: () => Promise<void>;
};

export type Outcome = {
  timer: Timer | null;
  /** « Terminer » was pressed on the notification: the session whose end screen must open. */
  finishing: string | null;
  failure?: { error: unknown };
};

/**
 * One action at a time, from the app or the notification. Each first applies the buttons pressed
 * meanwhile, at their own time, and ends with a read, which the notification then follows.
 */
export function createTimerActions(db: Db, deliver: (outcome: Outcome) => void): TimerActions {
  const queue = createQueue();
  let finishing: string | null = null;

  async function takePresses(): Promise<boolean> {
    const presses = await applyPresses(db);
    if (presses.finishing !== null) finishing = presses.finishing;
    return presses.applied;
  }

  async function refresh(): Promise<Timer | null> {
    const timer = await getTimer(db);
    // Resumed, ended or cancelled since: there is nothing to end any more.
    if (timer?.startedAt !== finishing || timer?.runningSince !== null) finishing = null;
    deliver({ timer, finishing });
    return timer;
  }

  function run(action: () => Promise<void>): Promise<void> {
    return queue(async () => {
      let upToDate = false;
      try {
        await takePresses();
        upToDate = true;
        await action();
      } finally {
        try {
          const timer = await refresh();
          // Presses still waiting: showing the timer would undo them on the notification.
          if (upToDate) await followTimer(db, timer);
        } catch (error) {
          deliver({ timer: null, finishing: null, failure: { error } });
        }
      }
    });
  }

  /** Presses that cannot be applied stay in memory: the next action tries again. */
  const reload = () => run(() => Promise.resolve()).catch(() => undefined);

  return {
    start: async (bookId) => {
      await run(() => startTimer(db, bookId, new Date()));
      // Not awaited: the timer already runs. Android ignored the notification shown before the yes.
      askPermissionOnce(db)
        .then((allowed) => (allowed ? reload() : undefined))
        .catch(() => undefined);
    },
    pause: () => run(() => pauseTimer(db, new Date())),
    resume: () => run(() => resumeTimer(db, new Date())),
    finish: (minutes) => run(() => finishTimer(db, minutes, new Date())),
    discard: (startedAt) => run(() => discardTimer(db, startedAt)),
    reload,
    latest: () =>
      queue(async () => {
        if (!(await takePresses())) return getTimer(db);
        const timer = await refresh();
        await followTimer(db, timer);
        return timer;
      }),
    endOpened: () => {
      finishing = null;
      return reload();
    },
  };
}
