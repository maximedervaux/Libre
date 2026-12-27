import { useSQLiteContext } from 'expo-sqlite';
import {
  createContext, type ReactNode, useContext, useEffect, useMemo, useState,
} from 'react';
import { Alert } from 'react-native';
import { loadDyslexicFont } from './dyslexicFont';
import { DYSLEXIC, type Typeface, USUAL } from './typeface';
import { createTypefaceChoice } from './typefaceChoice';

type TypefaceState = { typeface: Typeface; toggle: () => void };

/** The usual font outside the provider: on the error screen. */
const TypefaceContext = createContext<TypefaceState>({ typeface: USUAL, toggle: () => undefined });

/**
 * One font for the whole app. Nothing is drawn before the choice is known and its font loaded:
 * plain paper for an instant, instead of texts that change under the eyes.
 */
export function TypefaceProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [dyslexic, setDyslexic] = useState<boolean | null>(null);
  const [choice] = useState(() => createTypefaceChoice(db, loadDyslexicFont, setDyslexic));
  useEffect(() => void choice.load(), [choice]);

  const value = useMemo(
    () => ({
      typeface: dyslexic ? DYSLEXIC : USUAL,
      toggle: () =>
        void choice.toggle().catch(() => Alert.alert('La police n’a pas pu être changée.')),
    }),
    [dyslexic, choice],
  );
  if (dyslexic === null) return null;
  return <TypefaceContext value={value}>{children}</TypefaceContext>;
}

export function useTypeface(): Typeface {
  return useContext(TypefaceContext).typeface;
}

/** For the settings. */
export function useTypefaceChoice() {
  const { typeface, toggle } = useContext(TypefaceContext);
  return { dyslexic: typeface.dyslexic, toggle };
}
