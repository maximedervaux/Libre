import { router, useIsFocused } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, Platform } from 'react-native';
import { AchievementSheet } from '../achievements/AchievementSheet';
import type { Achievement, Reward } from '../achievements/catalog';
import { markCelebrated } from '../achievements/celebrate';
import { useFinish } from '../book3d/FinishProvider';
import { APP } from '../shared/appVersion';
import { markNewsSeen } from '../whatsNew/news';
import { useTimer } from '../timer/TimerProvider';
import { NewsSheet } from '../whatsNew/NewsSheet';
import { sheetToShow } from './sheets';

/** A new object at each load of the home screen. */
type Props = { data: { news: string[]; unlocked: Achievement[] } };

/**
 * What an update brought, then the achievements unlocked. Only on the home screen, focused and
 * loaded: never over the presentation, a scan, another sheet or the lock screen.
 */
export function HomeSheets({ data }: Props) {
  const { news, unlocked } = data;
  const db = useSQLiteContext();
  const focused = useIsFocused();
  const { locked } = useTimer();
  const { choose } = useFinish();
  /** The load whose news were closed, and whether their sheet has left the screen. */
  const [newsClosed, setNewsClosed] = useState<{ on: object; gone: boolean }>();
  // The load whose achievements were dealt with: the next one, on the next focus, has none left.
  const [celebratedFor, setCelebratedFor] = useState<object>();
  const sheet = sheetToShow({
    focused: focused && !locked,
    news: news.length > 0 && !newsClosed,
    // Never beyond this load, whatever iOS says.
    newsLeaving: newsClosed?.on === data && !newsClosed.gone,
    achievements: unlocked.length > 0 && celebratedFor !== data,
  });

  function closeNews() {
    // Android does not tell when a sheet is gone, and does not need it.
    setNewsClosed({ on: data, gone: Platform.OS !== 'ios' });
    // Not saved: they show once more at the next launch, which is not worth an alert.
    markNewsSeen(db, APP).catch(() => undefined);
  }

  async function celebrate() {
    setCelebratedFor(data);
    try {
      await markCelebrated(db, unlocked.map(({ id }) => id));
    } catch {
      const several = unlocked.length > 1;
      Alert.alert(
        several
          ? 'Ces succès n’ont pas pu être enregistrés.'
          : 'Ce succès n’a pas pu être enregistré.',
        several ? 'Ils vous seront montrés de nouveau.' : 'Il vous sera montré de nouveau.',
      );
    }
  }

  /** « Essayer » puts the finish on every book, and shows it: the home screen may have no book to wear it. */
  async function tryReward(reward: Reward) {
    void celebrate();
    try {
      await (reward.kind === 'edge' ? choose('edge', reward.id) : choose('ribbon', reward.id));
      router.navigate('/finitions');
    } catch {
      Alert.alert('Cette finition n’a pas pu être appliquée.', 'Vous la trouverez dans le Profil.');
    }
  }

  return (
    <>
      <NewsSheet
        lines={news}
        visible={sheet === 'news'}
        onClose={closeNews}
        onGone={() => setNewsClosed((closed) => closed && { ...closed, gone: true })}
      />
      <AchievementSheet
        achievements={unlocked}
        visible={sheet === 'achievements'}
        onTry={(reward) => void tryReward(reward)}
        onLater={() => void celebrate()}
      />
    </>
  );
}
