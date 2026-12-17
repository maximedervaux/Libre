import { router } from 'expo-router';
import { type ReactNode, useEffect } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { BackupLink } from '../../backup/BackupLink';
import { listBooks } from '../../books/books';
import { listActivity, listCurrentBooks } from '../../home/activity';
import { ActivityList } from '../../home/ActivityList';
import { CurrentBooks } from '../../home/CurrentBooks';
import { finishedCounts, minutesByDate, weekDays, yearStart } from '../../readings/stats';
import { WeekChart } from '../../readings/WeekChart';
import { YearGrid } from '../../readings/YearGrid';
import { formatMinutes, toLocalDate } from '../../shared/dates';
import type { Db } from '../../shared/db';
import { space } from '../../shared/theme';
import { Button } from '../../shared/ui/Button';
import { Empty } from '../../shared/ui/Empty';
import { Screen } from '../../shared/ui/Screen';
import { Body, Hero, Label, Title } from '../../shared/ui/Text';
import { useQuery } from '../../shared/useQuery';

async function loadHome(db: Db) {
  const now = new Date();
  const today = toLocalDate(now);
  const [books, current, minutes, activity] = await Promise.all([
    listBooks(db), listCurrentBooks(db), minutesByDate(db, yearStart(today)), listActivity(db),
  ]);
  const week = weekDays(today);
  return {
    today,
    isEmpty: books.length === 0,
    finished: finishedCounts(books, now.getFullYear()),
    current,
    minutes,
    week,
    weekTotal: week.reduce((sum, date) => sum + (minutes.get(date) ?? 0), 0),
    activity,
  };
}

export default function Home() {
  const { data, reload } = useQuery(loadHome);

  // The day may have changed while the app was in the background.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') reload();
    });
    return () => subscription.remove();
  }, [reload]);

  if (!data) return <Screen>{null}</Screen>;
  if (data.isEmpty) {
    return (
      <Screen scroll>
        <BackupLink />
        <Empty>Il n’y a rien ici. C’est voulu.</Empty>
        <Button label="Ajouter un livre" onPress={() => router.push('/scan')} />
      </Screen>
    );
  }
  return (
    <Screen scroll>
      <View style={styles.header}>
        <Title>Libre</Title>
        <BackupLink />
      </View>
      <CurrentBooks books={data.current} />
      <Section title="Cette semaine">
        <Hero numberOfLines={1} adjustsFontSizeToFit>{formatMinutes(data.weekTotal)}</Hero>
        <WeekChart days={data.week} minutes={data.minutes} />
      </Section>
      <Section title="Douze mois">
        <YearGrid minutes={data.minutes} today={data.today} />
      </Section>
      <Section title="Livres terminés">
        <Title>{data.finished.year} cette année</Title>
        <Body>{data.finished.total} au total</Body>
      </Section>
      <Section title="Activité">
        <ActivityList activity={data.activity} />
      </Section>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Label accessibilityRole="header">{title}</Label>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' },
  section: { gap: space.s, marginTop: space.m },
});
