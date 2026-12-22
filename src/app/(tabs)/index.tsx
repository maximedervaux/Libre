import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, StyleSheet } from 'react-native';
import { AchievementSheet } from '../../achievements/AchievementSheet';
import type { Reward } from '../../achievements/catalog';
import { markCelebrated, newlyUnlocked } from '../../achievements/celebrate';
import { useFinish } from '../../book3d/FinishProvider';
import { hasBooks } from '../../books/books';
import { listActivity, listCurrentBooks } from '../../home/activity';
import { ActivityList } from '../../home/ActivityList';
import { CurrentBooks } from '../../home/CurrentBooks';
import { minutesByDate, mondayOf, weekDays } from '../../readings/stats';
import { WeekChart } from '../../readings/WeekChart';
import { formatMinutes, toLocalDate } from '../../shared/dates';
import type { Db } from '../../shared/db';
import { colors, space } from '../../shared/theme';
import { Button } from '../../shared/ui/Button';
import { Card } from '../../shared/ui/Card';
import { Empty } from '../../shared/ui/Empty';
import { Screen } from '../../shared/ui/Screen';
import { Section } from '../../shared/ui/Section';
import { Hero, Label, Title } from '../../shared/ui/Text';
import { useQuery } from '../../shared/useQuery';
import { useReloadOnReturn } from '../../shared/useReloadOnReturn';
import { useTimer } from '../../timer/TimerProvider';

async function loadHome(db: Db) {
  const now = new Date();
  const today = toLocalDate(now);
  const [anyBook, current, minutes, activity, unlocked] = await Promise.all([
    hasBooks(db), listCurrentBooks(db), minutesByDate(db, mondayOf(today)), listActivity(db),
    newlyUnlocked(db, now),
  ]);
  const week = weekDays(today);
  return {
    isEmpty: !anyBook,
    current,
    minutes,
    week,
    today,
    weekTotal: week.reduce((sum, date) => sum + (minutes.get(date) ?? 0), 0),
    activity,
    unlocked,
  };
}

export default function Home() {
  const db = useSQLiteContext();
  const focused = useIsFocused();
  const { locked } = useTimer();
  const { data, reload } = useQuery(loadHome);
  useReloadOnReturn(reload);
  const { choose, reload: reloadFinish } = useFinish();
  // Books added or deleted elsewhere may have locked the finish worn: the covers show it.
  useFocusEffect(reloadFinish);
  // The load whose achievements were dealt with: the next one, on the next focus, has none left.
  const [closedFor, setClosedFor] = useState<object>();

  async function celebrate() {
    if (!data) return;
    setClosedFor(data);
    try {
      await markCelebrated(db, data.unlocked.map(({ id }) => id));
    } catch {
      Alert.alert(
        data.unlocked.length > 1
          ? 'Ces succès n’ont pas pu être enregistrés.'
          : 'Ce succès n’a pas pu être enregistré.',
        data.unlocked.length > 1 ? 'Ils vous seront montrés de nouveau.' : 'Il vous sera montré de nouveau.',
      );
    }
  }

  /** « Essayer » puts the finish on every book, then celebrates like « Plus tard ». */
  async function tryReward(reward: Reward) {
    void celebrate();
    try {
      await (reward.kind === 'edge' ? choose('edge', reward.id) : choose('ribbon', reward.id));
    } catch {
      Alert.alert('Cette finition n’a pas pu être appliquée.', 'Vous la trouverez dans le Profil.');
    }
  }

  if (!data) return <Screen>{null}</Screen>;
  if (data.isEmpty) {
    return (
      <Screen scroll>
        <Empty>Il n’y a rien ici. C’est voulu.</Empty>
        <Button label="Ajouter un livre" onPress={() => router.push('/scan')} />
      </Screen>
    );
  }
  return (
    <Screen scroll>
      <Title>Libre</Title>
      <CurrentBooks books={data.current} />
      <Card tone="sunset" style={styles.week}>
        {/* Muted is too pale on a colour: the label is ink, like the rest. */}
        <Label accessibilityRole="header" style={styles.label}>Cette semaine</Label>
        <Hero numberOfLines={1} adjustsFontSizeToFit>{formatMinutes(data.weekTotal)}</Hero>
        <WeekChart days={data.week} minutes={data.minutes} today={data.today} />
      </Card>
      <Section title="Activité">
        <ActivityList activity={data.activity} />
      </Section>
      {/* Only here, focused and loaded: never over the presentation, a scan, another sheet or the lock. */}
      <AchievementSheet
        achievements={data.unlocked}
        visible={focused && !locked && closedFor !== data}
        onTry={(reward) => void tryReward(reward)}
        onLater={() => void celebrate()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Apart from the carousel, like a section.
  week: { marginTop: space.m },
  label: { color: colors.ink },
});
