import { useSQLiteContext } from 'expo-sqlite';
import {
  createContext, type ReactNode, useContext, useEffect, useMemo, useState,
} from 'react';
import { Alert } from 'react-native';
import type { ProgressMode } from './progress';
import { createModeStore, toggleAction } from './progressMode';

type ModeState = {
  /** Null until it has been read, just after launch. */
  mode: ProgressMode | null;
  toggle: () => void;
};

const ModeContext = createContext<ModeState>({ mode: null, toggle: () => undefined });

/** One choice for every progress, also on the home screen left under a book's page. */
export function ProgressModeProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [mode, setMode] = useState<ProgressMode | null>(null);
  const [store] = useState(() => createModeStore(db, setMode));
  useEffect(() => void store.load(), [store]);

  const value = useMemo(
    () => ({
      mode,
      toggle: () =>
        void store.toggle().catch(() => Alert.alert('Ce choix n’a pas pu être enregistré.')),
    }),
    [mode, store],
  );
  return <ModeContext value={value}>{children}</ModeContext>;
}

/** `accessibility` goes on the element a screen reader reads, which may be a whole card. */
export function useProgressMode() {
  const { mode, toggle } = useContext(ModeContext);
  const accessibility = {
    accessibilityActions: [toggleAction(mode ?? 'pages')],
    onAccessibilityAction: toggle,
    // The label is the same in both modes: this one tells them apart in the Maestro flows.
    testID: `progression-${mode ?? 'pages'}`,
  };
  return { mode, toggle, accessibility };
}
