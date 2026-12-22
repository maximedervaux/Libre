import type { Accent } from '../shared/theme';

export type Page = {
  title: string;
  /** A single word never breaks: it shrinks to fit on its line. */
  titleLines: 1 | 2;
  line: string;
  /** Said smaller, after the rest. */
  aside?: string;
  tone: Accent;
};

/** The presentation of the first launch, word for word from the spec (section 10). */
export const PAGES: readonly Page[] = [
  {
    title: 'Libre.',
    titleLines: 1,
    line: 'Le carnet de bord de vos livres papier.',
    tone: 'peach',
  },
  {
    title: 'Scannez.',
    titleLines: 1,
    line: 'Un code-barres, et le livre apparaît.',
    tone: 'lavender',
  },
  {
    title: 'Lisez.',
    titleLines: 1,
    line: 'Lancez le minuteur, posez le téléphone.',
    tone: 'butter',
  },
  {
    title: 'Classez. Débloquez.',
    titleLines: 2,
    line: 'Vos préférés en haut, des finitions pour vos livres.',
    tone: 'sage',
  },
  {
    title: 'Tout reste chez vous.',
    titleLines: 2,
    line: 'Pas de compte, pas de serveur, pas de pub. Seul le code-barres sort du téléphone.',
    aside: 'Fait en France. Exportez vos données de temps en temps : c’est votre seule sauvegarde.',
    tone: 'peach',
  },
];

export const LAST = PAGES.length - 1;
