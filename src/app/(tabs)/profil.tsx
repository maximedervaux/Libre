import { router, useFocusEffect } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { AchievementPreview } from '../../achievements/AchievementPreview';
import { computeUnlocked } from '../../achievements/compute';
import { useFinish } from '../../book3d/FinishProvider';
import { listBooks } from '../../books/books';
import { listCurrentBooks } from '../../home/activity';
import { FinishPreview } from '../../profile/FinishPreview';
import { GenreCounts } from '../../profile/GenreCounts';
import { TotalCards } from '../../profile/TotalCards';
import { countByGenre, readingTotals } from '../../profile/totals';
import { finishedCounts, minutesByDate, yearStart } from '../../readings/stats';
import { YearGrid } from '../../readings/YearGrid';
import { toLocalDate } from '../../shared/dates';
import type { Db } from '../../shared/db';
import { space } from '../../shared/theme';
import { IconButton } from '../../shared/ui/IconButton';
import { Screen } from '../../shared/ui/Screen';
import { Section } from '../../shared/ui/Section';
import { SectionLink } from '../../shared/ui/SectionLink';
import { Title } from '../../shared/ui/Text';
import { useQuery } from '../../shared/useQuery';
import { useReloadOnReturn } from '../../shared/useReloadOnReturn';

async function loadProfile(db: Db) {
  const now = new Date();
  const today = toLocalDate(now);
  const [books, minutes, totals, unlocked, current] = await Promise.all([
    listBooks(db), minutesByDate(db, yearStart(today)), readingTotals(db), computeUnlocked(db, now),
    listCurrentBooks(db),
  ]);
  return {
    today,
    minutes,
    totals,
    finished: finishedCounts(books, now.getFullYear()),
    genres: countByGenre(books),
    unlocked,
    preview: current[0]?.book ?? null,
  };
}

export default function Profile() {
  const { data, reload } = useQuery(loadProfile);
  useReloadOnReturn(reload);
  const { reload: reloadFinish } = useFinish();
  // Achievements may have been won or lost elsewhere: the book of the preview follows.
  useFocusEffect(reloadFinish);
  return (
    <Screen scroll>
      <View style={styles.heading}>
        <Title numberOfLines={1} adjustsFontSizeToFit>Profil</Title>
        <IconButton
          icon="settings"
          label="Réglages"
          tone="outlined"
          onPress={() => router.navigate('/reglages')}
        />
      </View>
      {data && (
        <>
          <Section title="Douze mois">
            <YearGrid minutes={data.minutes} today={data.today} />
          </Section>
          <TotalCards totals={data.totals} finished={data.finished} />
          {data.genres.length > 0 && (
            <Section title="Genres">
              <GenreCounts counts={data.genres} />
            </Section>
          )}
          <Section
            title="Succès"
            action={
              <SectionLink
                label="Tout voir"
                accessibilityLabel="Tout voir, succès"
                onPress={() => router.navigate('/succes')}
              />
            }
          >
            <AchievementPreview unlocked={data.unlocked} />
          </Section>
          <Section
            title="Finitions"
            action={
              <SectionLink
                label="Personnaliser"
                accessibilityLabel="Personnaliser les finitions"
                onPress={() => router.navigate('/finitions')}
              />
            }
          >
            <FinishPreview book={data.preview} height={120} />
          </Section>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.s,
  },
});
