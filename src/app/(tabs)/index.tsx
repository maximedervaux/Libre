import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { StyleSheet } from 'react-native';
import { newlyUnlocked } from '../../achievements/celebrate';
import { useFinish } from '../../book3d/FinishProvider';
import { BackupReminder } from '../../backup/BackupReminder';
import { backupReminder, snoozeReminder } from '../../backup/reminder';
import { hasBooks } from '../../books/books';
import { listActivity, listCurrentBooks } from '../../home/activity';
import { ActivityList } from '../../home/ActivityList';
import { CurrentBooks } from '../../home/CurrentBooks';
import { HomeSheets } from '../../home/HomeSheets';
import { minutesByDate, mondayOf, weekDays } from '../../readings/stats';
import { WeekChart } from '../../readings/WeekChart';
import { APP } from '../../shared/appVersion';
import { formatMinutes, toLocalDate } from '../../shared/dates';
import type { Db } from '../../shared/db';
import { colors, space } from '../../shared/theme';
import { Button } from '../../shared/ui/Button';
import { Card } from '../../shared/ui/Card';
import { Empty } from '../../shared/ui/Empty';
import { Screen } from '../../shared/ui/Screen';
import { Section } from '../../shared/ui/Section';
import { Hero, Label, Title } from '../../shared/ui/Text';
import { useOnce } from '../../shared/useOnce';
import { useQuery } from '../../shared/useQuery';
import { useReloadOnReturn } from '../../shared/useReloadOnReturn';
import { unseenNews } from '../../whatsNew/news';

async function loadHome(db: Db) {
  const now = new Date();
  const today = toLocalDate(now);
  const [anyBook, current, minutes, activity, unlocked, news, reminder] = await Promise.all([
    hasBooks(db), listCurrentBooks(db), minutesByDate(db, mondayOf(today)), listActivity(db),
    newlyUnlocked(db, now), unseenNews(db, APP), backupReminder(db, now),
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
    news,
    reminder,
  };
}

type HomeData = Awaited<ReturnType<typeof loadHome>>;

export default function Home() {
  const { data, reload } = useQuery(loadHome);
  useReloadOnReturn(reload);
  const { reload: reloadFinish } = useFinish();
  // Books added or deleted elsewhere may have locked the finish worn: the covers show it.
  useFocusEffect(reloadFinish);
  if (!data) return <Screen>{null}</Screen>;
  return (
    <>
      {data.isEmpty ? <NoBook /> : <Dashboard data={data} reload={reload} />}
      <HomeSheets data={data} />
    </>
  );
}

function NoBook() {
  return (
    <Screen scroll>
      <Empty mascot>Il n’y a rien ici. C’est voulu.</Empty>
      <Button label="Ajouter un livre" onPress={() => router.push('/scan')} />
    </Screen>
  );
}

function Dashboard({ data, reload }: { data: HomeData; reload: () => void }) {
  const db = useSQLiteContext();
  const { once } = useOnce(true);
  const later = () =>
    void once(async () => {
      await snoozeReminder(db, new Date());
      reload();
    }, () => undefined);
  return (
    <Screen scroll>
      <Title>Libre</Title>
      <CurrentBooks books={data.current} />
      <Card tone="sunset" style={styles.week}>
        {/* Muted is too pale on a colour: the label is ink, like the rest. */}
        <Label accessibilityRole="header" style={styles.label}>Cette semaine</Label>
        <Hero numberOfLines={1} adjustsFontSizeToFit>{formatMinutes(data.weekTotal)}</Hero>
        <WeekChart
          key={data.today}
          days={data.week}
          minutes={data.minutes}
          today={data.today}
        />
      </Card>
      {data.reminder && <BackupReminder last={data.reminder.last} onLater={later} />}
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
