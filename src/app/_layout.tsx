import { type ErrorBoundaryProps, Stack } from 'expo-router';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { Platform, StatusBar } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { FinishProvider } from '../book3d/FinishProvider';
import { resumeCovers } from '../books/reloadCovers';
import { ProgressModeProvider } from '../notes/useProgressMode';
import { recordCrashes, saveError } from '../report/lastError';
import { sendReport } from '../report/sendReport';
import { migrate } from '../shared/migrations';
import { colors, fonts } from '../shared/theme';
import { DYSLEXIC_FONT } from '../shared/typeface';
import { Button } from '../shared/ui/Button';
import { Screen } from '../shared/ui/Screen';
import { Body, Muted } from '../shared/ui/Text';
import { TypefaceProvider, useTypeface } from '../shared/useTypeface';
import { LockedSession } from '../timer/LockedSession';
import { TimerProvider } from '../timer/TimerProvider';

recordCrashes();

/** Dark icons on paper. Without it, a real Android build shows them white; Expo Go hides that. */
const DARK_ICONS = <StatusBar barStyle="dark-content" />;

/** Also catches a database that cannot be opened or read. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  // Still there for a report sent later, from the settings.
  useEffect(() => saveError(error, new Date()), [error]);
  return (
    <Screen scroll>
      {DARK_ICONS}
      <Body>Un problème empêche d’afficher l’app.</Body>
      <Muted>{error.message}</Muted>
      <Button label="Réessayer" onPress={() => void retry()} />
      <Button label="Signaler un problème" onPress={() => void sendReport(error)} />
    </Screen>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.paper }}>
      {DARK_ICONS}
      <SQLiteProvider databaseName="libre.db" onInit={migrate}>
        <TypefaceProvider>
          <TimerProvider>
            <FinishProvider>
              <ProgressModeProvider>
                <Screens />
                <LockedSession />
              </ProgressModeProvider>
            </FinishProvider>
          </TimerProvider>
        </TypefaceProvider>
      </SQLiteProvider>
    </GestureHandlerRootView>
  );
}

/** What the system gives a header title. Only asked for when another font needs less. */
const HEADER_SIZE = Platform.select({ ios: 17, default: 20 });

/** A sheet as tall as its content, over the book's page. */
const PANEL = {
  presentation: 'formSheet',
  sheetAllowedDetents: 'fitToContents',
  sheetGrabberVisible: true,
  sheetCornerRadius: 24,
  headerShown: false,
} as const;

function Screens() {
  const { dyslexic, size } = useTypeface();
  const db = useSQLiteContext();
  // In the background: no screen waits for it.
  useEffect(() => void resumeCovers(db), [db]);
  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: colors.paper },
        headerStyle: { backgroundColor: colors.paper },
        headerShadowVisible: false,
        headerTintColor: colors.ink,
        headerTitleStyle: dyslexic
          ? { fontFamily: DYSLEXIC_FONT, fontSize: Math.round(HEADER_SIZE * size) }
          : { fontFamily: fonts.serif },
        headerBackButtonDisplayMode: 'minimal',
        // iOS 26 goes back from anywhere: turning a book would leave the screen.
        fullScreenGestureEnabled: false,
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Libre' }} />
      <Stack.Screen name="bienvenue" options={{ headerShown: false, title: 'Bienvenue' }} />
      <Stack.Screen name="reglages" options={{ title: 'Réglages' }} />
      <Stack.Screen name="succes" options={{ title: 'Succès' }} />
      <Stack.Screen name="finitions" options={{ title: 'Finitions' }} />
      <Stack.Screen name="importer" options={{ title: 'Importer' }} />
      <Stack.Screen name="temps" options={PANEL} />
      <Stack.Screen name="page" options={PANEL} />
    </Stack>
  );
}
