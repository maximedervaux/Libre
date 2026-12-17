import { useSQLiteContext } from 'expo-sqlite';
import {
  createContext, type ReactNode, useContext, useEffect, useMemo, useState,
} from 'react';
import type { Db } from '../shared/db';
import { createQueue } from '../shared/transaction';
import {
  discardTimer, finishTimer, getTimer, pauseTimer, resumeTimer, startTimer, type Timer,
} from './timer';

/** An action rejects when it fails: its caller tells the reader. `reload` never rejects. */
type TimerActions = {
  start: (bookId: string) => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  finish: (minutes: number) => Promise<void>;
  /** Only the timer started at `startedAt`, the one the reader saw. */
  discard: (startedAt: string) => Promise<void>;
  /** For a change made elsewhere: book deleted, backup restored. */
  reload: () => Promise<void>;
};

type Outcome = { timer: Timer | null; failure?: { error: unknown } };

const TimerContext = createContext<(TimerActions & { timer: Timer | null }) | null>(null);

/** One action at a time, each followed by a read. */
function createActions(db: Db, deliver: (outcome: Outcome) => void): TimerActions {
  const queue = createQueue();

  async function read() {
    try {
      deliver({ timer: await getTimer(db) });
    } catch (error) {
      deliver({ timer: null, failure: { error } });
    }
  }
  function run(action: () => Promise<void>): Promise<void> {
    return queue(() => action().finally(read));
  }

  return {
    start: (bookId) => run(() => startTimer(db, bookId, new Date())),
    pause: () => run(() => pauseTimer(db, new Date())),
    resume: () => run(() => resumeTimer(db, new Date())),
    finish: (minutes) => run(() => finishTimer(db, minutes, new Date())),
    discard: (startedAt) => run(() => discardTimer(db, startedAt)),
    reload: () => run(() => Promise.resolve()),
  };
}

/** A failed read is thrown while rendering, for the ErrorBoundary. */
export function TimerProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [{ timer, failure }, setOutcome] = useState<Outcome>({ timer: null });
  const [actions] = useState(() => createActions(db, setOutcome));
  const value = useMemo(() => ({ ...actions, timer }), [actions, timer]);

  useEffect(() => void actions.reload(), [actions]);

  if (failure) throw failure.error;
  return <TimerContext value={value}>{children}</TimerContext>;
}

export function useTimer() {
  const value = useContext(TimerContext);
  if (value === null) throw new Error('useTimer must be used within a <TimerProvider>');
  return value;
}
