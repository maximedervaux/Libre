import type { Accent } from '../shared/theme';

export type Page = {
  title: string;
  /** One paragraph each. */
  lines: string[];
  /** Said smaller, after the rest. */
  aside?: string;
  tone: Accent;
};

/** The presentation of the first launch, word for word from the spec (section 10). */
export const PAGES: Page[] = [
  {
    title: 'Bienvenue dans Libre.',
    lines: [
      'Le carnet de bord de vos livres papier. Scannez, lisez, classez. C’est tout, et c’est déjà beaucoup.',
    ],
    tone: 'peach',
  },
  {
    title: 'Tout reste chez vous.',
    lines: [
      'Pas de compte, pas de serveur, pas de pub. Vos livres, vos notes et vos temps de lecture vivent sur ce téléphone, et nulle part ailleurs. Pour trouver une couverture, Libre n’envoie que le code-barres du livre.',
    ],
    aside: 'Une app qui ne vous espionne pas. Oui, ça existe encore.',
    tone: 'lavender',
  },
  {
    title: 'Comment ça marche.',
    lines: [
      'Scannez le code-barres : le livre apparaît en 3D.',
      'Lancez le minuteur quand vous lisez.',
      'Classez vos préférés et débloquez des succès.',
    ],
    tone: 'butter',
  },
  {
    title: 'Vous aimez ? C’est français.',
    lines: [
      'Libre est fait en France, avec du café et un peu trop de livres. Pensez à exporter vos données de temps en temps : c’est votre seule sauvegarde.',
    ],
    tone: 'sage',
  },
];
