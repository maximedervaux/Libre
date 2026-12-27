import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet } from 'react-native';
import { AchievementPreview } from '../../achievements/AchievementPreview';
import { computeUnlocked } from '../../achievements/compute';
import { BackupSection } from '../../backup/BackupSection';
import { useFinish } from '../../book3d/FinishProvider';
import { listBooks } from '../../books/books';
import { listCurrentBooks } from '../../home/activity';
import { FinishPreview } from '../../profile/FinishPreview';
import { GenreCounts } from '../../profile/GenreCounts';
import { countByGenre, readingTotals } from '../../profile/totals';
import { finishedCounts, minutesByDate, yearStart } from '../../readings/stats';
import { YearGrid } from '../../readings/YearGrid';
import { APP } from '../../shared/appVersion';
import { formatMinutes, toLocalDate } from '../../shared/dates';
import type { Db } from '../../shared/db';
import { colors } from '../../shared/theme';
import { Button } from '../../shared/ui/Button';
import { Card } from '../../shared/ui/Card';
import { Checkbox } from '../../shared/ui/Checkbox';
import { Screen } from '../../shared/ui/Screen';
import { Section } from '../../shared/ui/Section';
import { Body, Hero, Label, Muted, Title } from '../../shared/ui/Text';
import { useQuery } from '../../shared/useQuery';
import { useReloadOnReturn } from '../../shared/useReloadOnReturn';
import { useTypefaceChoice } from '../../shared/useTypeface';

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
  const { dyslexic, toggle: toggleFont } = useTypefaceChoice();
  // Achievements may have been won or lost elsewhere: the book of the preview follows.
  useFocusEffect(reloadFinish);
  // After an import, a finish no longer unlocked goes back to the default.
  const imported = useCallback(() => {
    reload();
    reloadFinish();
  }, [reload, reloadFinish]);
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
            <AchievementPreview unlocked={data.unlocked} />
            <Button label="Tout voir" onPress={() => router.navigate('/succes')} />
          </Section>
          <Section title="Finitions">
            <FinishPreview book={data.preview} height={120} />
            <Button label="Personnaliser" onPress={() => router.navigate('/finitions')} />
          </Section>
          <Section title="Affichage">
            <Checkbox
              label="Police adaptée à la dyslexie"
              hint="Des lettres plus marquées et plus espacées, dans toute l’app."
              checked={dyslexic}
              onPress={toggleFont}
            />
          </Section>
          <Section title="Mes données">
            <BackupSection onImported={imported} />
          </Section>
          <Button label="Revoir la présentation" onPress={() => router.push('/bienvenue')} />
        </>
      )}
      {APP.version !== null && <Muted style={styles.version}>{`Libre ${APP.version}`}</Muted>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.ink },
  version: { textAlign: 'center' },
});
