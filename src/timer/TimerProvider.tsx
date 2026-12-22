import { useSQLiteContext } from 'expo-sqlite';
import {
  createContext, type ReactNode, useContext, useEffect, useMemo, useState,
} from 'react';
import { createTimerActions, type Outcome, type TimerActions } from './timerActions';
import { useLockScreen } from './useLockScreen';

type TimerValue = TimerActions & Pick<Outcome, 'timer' | 'finishing'>;

const TimerContext = createContext<TimerValue | null>(null);

/** A failed read is thrown while rendering, for the ErrorBoundary. */
export function TimerProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [outcome, setOutcome] = useState<Outcome>({ timer: null, finishing: null });
  const { timer, finishing, failure } = outcome;
  const [actions] = useState(() => createTimerActions(db, setOutcome));
  const value = useMemo(() => ({ ...actions, timer, finishing }), [actions, timer, finishing]);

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
