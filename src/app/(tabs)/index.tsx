import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { listBooks } from '../../books/books';
import { listActivity, listCurrentBooks } from '../../home/activity';
import { ActivityList } from '../../home/ActivityList';
import { CurrentBooks } from '../../home/CurrentBooks';
import { ProfileLink } from '../../profile/ProfileLink';
import { minutesByDate, mondayOf, weekDays } from '../../readings/stats';
import { WeekChart } from '../../readings/WeekChart';
import { formatMinutes, toLocalDate } from '../../shared/dates';
import type { Db } from '../../shared/db';
import { Button } from '../../shared/ui/Button';
import { Empty } from '../../shared/ui/Empty';
import { Screen } from '../../shared/ui/Screen';
import { Section } from '../../shared/ui/Section';
import { Hero, Title } from '../../shared/ui/Text';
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
        <ProfileLink />
        <Empty>Il n’y a rien ici. C’est voulu.</Empty>
        <Button label="Ajouter un livre" onPress={() => router.push('/scan')} />
      </Screen>
    );
  }
  return (
    <Screen scroll>
      <View style={styles.header}>
        <Title>Libre</Title>
        <ProfileLink />
      </View>
      <CurrentBooks books={data.current} />
      <Section title="Cette semaine">
        <Hero numberOfLines={1} adjustsFontSizeToFit>{formatMinutes(data.weekTotal)}</Hero>
        <WeekChart days={data.week} minutes={data.minutes} />
      </Section>
      <Section title="Activité">
        <ActivityList activity={data.activity} />
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' },
});
