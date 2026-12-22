import { useSQLiteContext } from 'expo-sqlite';
import {
  createContext, type ReactNode, useContext, useEffect, useMemo, useState,
} from 'react';
import { createTimerActions, type Outcome, type TimerActions } from './timerActions';
import { useLocked } from './useLocked';
import { useLockScreen } from './useLockScreen';

type TimerValue = TimerActions &
  Pick<Outcome, 'timer' | 'finishing'> & {
    /** The phone is locked during a session: only `LockedSession` may show. */
    locked: boolean;
  };

const TimerContext = createContext<TimerValue | null>(null);

/** A failed read is thrown while rendering, for the ErrorBoundary. */
export function TimerProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [outcome, setOutcome] = useState<Outcome>({ timer: null, finishing: null });
  const { timer, finishing, failure } = outcome;
  const [actions] = useState(() => createTimerActions(db, setOutcome));
  const locked = useLocked(timer !== null);
  const value = useMemo(
    () => ({ ...actions, timer, finishing, locked }),
    [actions, timer, finishing, locked],
  );

  useEffect(() => void actions.reload(), [actions]);
  useLockScreen(actions.reload);

  if (failure) throw failure.error;
  return <TimerContext value={value}>{children}</TimerContext>;
}

export function useTimer() {
  const value = useContext(TimerContext);
  if (value === null) throw new Error('useTimer must be used within a <TimerProvider>');
  return value;
}
