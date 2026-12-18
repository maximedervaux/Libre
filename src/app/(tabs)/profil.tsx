import { router } from 'expo-router';
import { StyleSheet } from 'react-native';
import { AchievementList } from '../../achievements/AchievementList';
import { computeUnlocked } from '../../achievements/compute';
import { BackupSection } from '../../backup/BackupSection';
import { listBooks } from '../../books/books';
import { GenreCounts } from '../../profile/GenreCounts';
import { countByGenre, readingTotals } from '../../profile/totals';
import { finishedCounts, minutesByDate, yearStart } from '../../readings/stats';
import { YearGrid } from '../../readings/YearGrid';
import { formatMinutes, toLocalDate } from '../../shared/dates';
import type { Db } from '../../shared/db';
import { colors } from '../../shared/theme';
import { Button } from '../../shared/ui/Button';
import { Card } from '../../shared/ui/Card';
import { Screen } from '../../shared/ui/Screen';
import { Section } from '../../shared/ui/Section';
import { Body, Hero, Label, Title } from '../../shared/ui/Text';
import { useQuery } from '../../shared/useQuery';
import { useReloadOnReturn } from '../../shared/useReloadOnReturn';

async function loadProfile(db: Db) {
  const now = new Date();
  const today = toLocalDate(now);
  const [books, minutes, totals, unlocked] = await Promise.all([
    listBooks(db), minutesByDate(db, yearStart(today)), readingTotals(db), computeUnlocked(db, now),
  ]);
  return {
    today,
    minutes,
    totals,
    finished: finishedCounts(books, now.getFullYear()),
    genres: countByGenre(books),
    unlocked,
  };
}

export default function Profile() {
  const { data, reload } = useQuery(loadProfile);
  useReloadOnReturn(reload);
  return (
    <Screen scroll>
      <Title numberOfLines={1} adjustsFontSizeToFit>Profil</Title>
      {data && (
        <>
          <Section title="Douze mois">
            <YearGrid minutes={data.minutes} today={data.today} />
          </Section>
          <Card tone="sunset">
            {/* Muted is too pale on a colour: the label is ink, like the rest. */}
            <Label accessibilityRole="header" style={styles.label}>En tout</Label>
            <Hero numberOfLines={1} adjustsFontSizeToFit>{formatMinutes(data.totals.minutes)}</Hero>
            <Body>{`${data.totals.days} ${data.totals.days > 1 ? 'jours' : 'jour'} de lecture`}</Body>
          </Card>
          <Card>
            <Label accessibilityRole="header" style={styles.label}>Livres terminés</Label>
            <Title>{data.finished.year} cette année</Title>
            <Body>{data.finished.total} au total</Body>
          </Card>
          {data.genres.length > 0 && (
            <Section title="Genres">
              <GenreCounts counts={data.genres} />
            </Section>
          )}
          <Section title="Succès">
            <AchievementList unlocked={data.unlocked} />
          </Section>
          <Section title="Mes données">
            <BackupSection onImported={reload} />
          </Section>
          <Button label="Revoir la présentation" onPress={() => router.push('/bienvenue')} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.ink },
});
