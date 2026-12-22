import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Book3D } from '../book3d/Book3D';
import { type Book, getBook } from '../books/books';
import { coverUri } from '../books/coverFiles';
import { formatMinutes } from '../shared/dates';
import { colors, space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { IconButton } from '../shared/ui/IconButton';
import { Hero, Muted, Title } from '../shared/ui/Text';
import { unlockPhone } from './lockScreen';
import { formatElapsed, type Timer } from './timer';
import { useTimer } from './TimerProvider';
import { useElapsed } from './useElapsed';
import { useLocked } from './useLocked';

const nothing = () => undefined;

/**
 * The session over the lock screen. A window of its own: it covers every screen, sheet and alert
 * of the app, and the back button does not close it.
 */
export function LockedSession() {
  const { timer } = useTimer();
  const locked = useLocked(timer !== null);
  if (timer === null || !locked) return null;
  return (
    <Modal visible statusBarTranslucent navigationBarTranslucent onRequestClose={nothing}>
      <Session timer={timer} />
    </Modal>
  );
}

function Session({ timer }: { timer: Timer }) {
  const { pause, resume } = useTimer();
  const book = useBook(timer.bookId);
  const insets = useSafeAreaInsets();
  const running = timer.runningSince !== null;

  async function attempt(action: () => Promise<void>) {
    try {
      await action();
    } catch {
      Alert.alert('Le minuteur n’a pas pu être modifié.');
    }
  }

  /** Paused at the time of the press, even if the reader then gives up unlocking. */
  async function end() {
    await pause();
    if (await unlockPhone()) router.navigate('/seance');
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + space.l, paddingBottom: insets.bottom + space.l },
      ]}
    >
      {book && (
        <>
          <Book3D coverUri={book.cover && coverUri(book.cover)} title={book.title} author={book.author} height={260} />
          <Title accessibilityRole="header" numberOfLines={2} style={styles.centred}>{book.title}</Title>
        </>
      )}
      <View style={styles.time}>
        <Elapsed timer={timer} />
        <Muted>{running ? 'Lecture en cours' : 'En pause'}</Muted>
      </View>
      <View style={styles.actions}>
        <IconButton
          large
          icon={running ? 'pause' : 'play'}
          label={running ? 'Mettre en pause' : 'Reprendre la lecture'}
          onPress={() => void attempt(running ? pause : resume)}
        />
        <IconButton
          large
          icon="square"
          label="Terminer la lecture"
          tone="outlined"
          onPress={() => void attempt(end)}
        />
      </View>
      <Button label="Déverrouiller" onPress={() => void unlockPhone()} />
    </ScrollView>
  );
}

/** Not `useQuery`, which waits for the focus of a screen. Without the book, the timer still works. */
function useBook(id: string): Book | null {
  const db = useSQLiteContext();
  const [book, setBook] = useState<Book | null>(null);
  useEffect(() => {
    let current = true;
    getBook(db, id).then((found) => current && setBook(found), nothing);
    return () => {
      current = false;
    };
  }, [db, id]);
  return book;
}

function Elapsed({ timer }: { timer: Timer }) {
  const ms = useElapsed(timer);
  return (
    <Hero
      numberOfLines={1}
      adjustsFontSizeToFit
      accessibilityLabel={`Temps lu : ${formatMinutes(Math.floor(ms / 60_000))}`}
      style={styles.elapsed}
    >
      {formatElapsed(ms)}
    </Hero>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  // Centred, and still scrolls at large font sizes.
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.l,
    paddingHorizontal: space.l,
  },
  centred: { textAlign: 'center' },
  time: { alignItems: 'center' },
  // The digits keep their place while they change.
  elapsed: { fontVariant: ['tabular-nums'] },
  actions: { flexDirection: 'row', gap: space.l },
});
