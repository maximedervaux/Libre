import { router } from 'expo-router';
import { StyleSheet } from 'react-native';
import { listBooks } from '../../books/books';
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

async function loadHome(db: Db) {
  const today = toLocalDate(new Date());
  const [books, current, minutes, activity] = await Promise.all([
    listBooks(db), listCurrentBooks(db), minutesByDate(db, mondayOf(today)), listActivity(db),
  ]);
  const week = weekDays(today);
  return {
    isEmpty: books.length === 0,
    current,
    minutes,
    week,
    today,
    weekTotal: week.reduce((sum, date) => sum + (minutes.get(date) ?? 0), 0),
    activity,
  };
}

export default function Home() {
  const { data, reload } = useQuery(loadHome);
  useReloadOnReturn(reload);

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
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Apart from the carousel, like a section.
  week: { marginTop: space.m },
  label: { color: colors.ink },
});
