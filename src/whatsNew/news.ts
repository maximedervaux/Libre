import type { Db } from '../shared/db';
import { getSetting, setSetting } from '../shared/settings';

export type App = { version: string | null; os: string };
type News = { line: string; os?: 'android' | 'ios' };

/**
 * What each version brings, in a few short lines. A version left out shows nothing. Only the last
 * one is ever shown: older ones can be removed.
 */
const RELEASES: { version: string; news: News[] }[] = [
  {
    version: '1.7.0',
    news: [
      { line: 'Trente succès à débloquer, dont vingt et un nouveaux.' },
      { line: 'Chacun offre sa finition : tranche arc-en-ciel, ruban corgi…' },
      { line: '« Essayer » montre tout de suite la finition sur votre livre.' },
      { line: 'Quand le clavier s’ouvre, le champ où vous écrivez reste bien visible.' },
    ],
  },
  {
    version: '1.6.0',
    news: [
      { line: 'Libre a une nouvelle icône : un corgi plongé dans son livre.' },
      { line: 'La police adaptée à la dyslexie change : plus douce, plus discrète.' },
      { line: 'Un souci ? « Signaler un problème » vous attend dans les Réglages.' },
      { line: 'Vous relisez l’e-mail avant l’envoi : rien ne part tout seul.' },
    ],
  },
  {
    version: '1.5.0',
    news: [
      { line: 'Touchez votre page pour la changer : plus besoin d’écrire une note.' },
      { line: 'Vos notes sans texte ont été retirées, votre page est conservée.' },
      { line: 'L’état d’un livre tient sur une seule ligne.' },
      { line: 'Un Profil plus court, et un écran Réglages pour le reste.' },
    ],
  },
  {
    version: '1.4.0',
    news: [
      { line: 'Vos photos de couverture sont maintenant dans la sauvegarde.' },
      { line: 'À l’import, elles retrouvent leur livre, même sur un autre téléphone.' },
      { line: 'L’accueil vous rappelle de sauvegarder, sans insister.' },
      { line: 'Vos anciennes sauvegardes s’importent toujours.' },
    ],
  },
  {
    version: '1.3.0',
    news: [
      { line: 'Dans les Réglages, importez votre liste de Babelio, Goodreads ou StoryGraph.' },
      { line: 'Un livre laissé en route ? Marquez-le « Abandonné », sans rien perdre.' },
      { line: 'Touchez un jour de « Cette semaine » pour voir votre temps de lecture.' },
      { line: 'Les succès débloqués se repèrent au premier coup d’œil.' },
      { line: 'Un livre terminé ? Voyez son bilan de lecture, aussi sur sa fiche.' },
    ],
  },
  {
    version: '1.2.0',
    news: [
      { line: 'Touchez « Reprendre » : la lecture repart de votre repère.' },
      { line: 'La séance s’affiche en grand sur l’écran verrouillé.', os: 'android' },
      { line: 'Une police adaptée à la dyslexie, à cocher dans les Réglages.' },
      { line: 'Une activité plus courte sur l’accueil.' },
      { line: 'Un seul bouton pour exporter vos données.' },
    ],
  },
];

/** Never announces what this phone does not have. */
export function newsOf({ version, os }: App): string[] {
  const news = RELEASES.find((release) => release.version === version)?.news ?? [];
  return news.filter((item) => item.os === undefined || item.os === os).map(({ line }) => line);
}

/** Empty when there is nothing to show: seen already, nothing written, or a first installation. */
export async function unseenNews(db: Db, app: App): Promise<string[]> {
  const [onboarded, seen] = await Promise.all([
    getSetting(db, 'onboarded'), getSetting(db, 'newsSeen'),
  ]);
  return onboarded === null || seen === app.version ? [] : newsOf(app);
}

export async function markNewsSeen(db: Db, { version }: App): Promise<void> {
  await setSetting(db, 'newsSeen', version);
}

/** The end of the presentation. The first time, there is no older version to compare with. */
export async function completeOnboarding(db: Db, app: App): Promise<void> {
  // In this order: stopped in between, the presentation comes back.
  if ((await getSetting(db, 'onboarded')) === null) await markNewsSeen(db, app);
  await setSetting(db, 'onboarded', '1');
}
