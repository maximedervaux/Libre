import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, AppState, StyleSheet, useWindowDimensions, View } from 'react-native';
import { formatMinutes } from '../shared/dates';
import { fonts, space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Body } from '../shared/ui/Text';
import { elapsed, formatElapsed, type Timer } from './timer';
import { useTimer } from './TimerProvider';

const MIN_WIDTH = 96;

type Props = { timer: Timer; title?: string };

export function TimerControls({ timer, title }: Props) {
  const { pause, resume } = useTimer();
  // Room for "10:00:00" at any font size: below it, the buttons go to their own line.
  const minWidth = MIN_WIDTH * useWindowDimensions().fontScale;

  async function attempt(action: () => Promise<void>) {
    try {
      await action();
    } catch {
      Alert.alert('Le minuteur n’a pas pu être modifié.');
    }
  }

  async function end() {
    await pause();
    router.navigate('/seance'); // unlike `push`, a double tap opens it once
  }

  return (
    <View style={styles.controls}>
      <View style={[styles.reading, { minWidth }]}>
        {title !== undefined && <Body numberOfLines={1}>{title}</Body>}
        <Elapsed timer={timer} />
      </View>
      <View style={styles.actions}>
        {timer.runningSince === null ? (
          <Button label="Reprendre" onPress={() => void attempt(resume)} />
        ) : (
          <Button label="Pause" onPress={() => void attempt(pause)} />
        )}
        <Button label="Terminer" onPress={() => void attempt(end)} />
      </View>
    </View>
  );
}

/** Holds the tick, so that nothing else renders every second. */
function Elapsed({ timer }: { timer: Timer }) {
  const [now, setNow] = useState(() => new Date());
  const running = timer.runningSince !== null;

  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(new Date());
    const interval = setInterval(tick, 1000);
    // The interval sleeps while the phone is locked: catch up at once on return.
    const subscription = AppState.addEventListener('change', tick);
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [running]);

  const ms = elapsed(timer, now);
  return (
    <Body
      numberOfLines={1}
      accessibilityLabel={`Temps lu : ${formatMinutes(Math.floor(ms / 60_000))}`}
      style={styles.elapsed}
    >
      {formatElapsed(ms)}
    </Body>
  );
}

const styles = StyleSheet.create({
  controls: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.s },
  reading: { flexGrow: 1, flexShrink: 1, flexBasis: MIN_WIDTH },
  elapsed: { fontFamily: fonts.mono },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
});
