/** Bookmark ribbons a reader can unlock. « Aucun » is the default and needs no id. */
export type RibbonId = 'red' | 'tricolor' | 'midnight' | 'sage' | 'gold';
/** Page edges a reader can unlock. Plain paper is the default and needs no id. */
export type EdgeId = 'marbled' | 'blue' | 'black' | 'gilded';

export type Reward = { kind: 'ribbon'; id: RibbonId } | { kind: 'edge'; id: EdgeId };

export type AchievementId =
  | 'firstPage'
  | 'cocorico'
  | 'nightOwl'
  | 'lastWord'
  | 'sevenDays'
  | 'jury'
  | 'quill'
  | 'bookworm'
  | 'hundredHours';

export type Achievement = {
  id: AchievementId;
  name: string;
  condition: string;
  line: string;
  reward: Reward;
};

export const REWARD_NAMES: Record<RibbonId | EdgeId, string> = {
  red: 'Ruban rouge',
  tricolor: 'Ruban tricolore',
  midnight: 'Ruban bleu nuit',
  sage: 'Ruban sauge',
  gold: 'Ruban or',
  marbled: 'Tranche jaspée',
  blue: 'Tranche bleue',
  black: 'Tranche noire',
  gilded: 'Tranche dorée',
};

/** The table of the spec, section 11, word for word and in its order. */
export const ACHIEVEMENTS: readonly Achievement[] = [
  {
    id: 'firstPage',
    name: 'Première page',
    condition: 'Ajouter un premier livre',
    line: 'Le début d’une belle histoire. Ou d’une pile à lire démesurée.',
    reward: { kind: 'ribbon', id: 'red' },
  },
  {
    id: 'cocorico',
    name: 'Cocorico',
    condition: 'Ajouter un livre dont l’ISBN commence par 9782 ou 97910',
    line: 'Vous aimez ? C’est français.',
    reward: { kind: 'ribbon', id: 'tricolor' },
  },
  {
    id: 'nightOwl',
    name: 'Oiseau de nuit',
    condition: 'Enregistrer un temps entre 23 h et 4 h',
    line: 'Encore un chapitre et au lit. Promis.',
    reward: { kind: 'ribbon', id: 'midnight' },
  },
  {
    id: 'lastWord',
    name: 'Le mot de la fin',
    condition: 'Terminer un premier livre',
    line: 'Premier livre terminé. Ça se fête… avec un autre livre.',
    reward: { kind: 'edge', id: 'marbled' },
  },
  {
    id: 'sevenDays',
    name: 'Sept sur sept',
    condition: 'Lire sept jours d’affilée',
    line: 'Sept jours de suite. Même le dimanche !',
    reward: { kind: 'edge', id: 'blue' },
  },
  {
    id: 'jury',
    name: 'Jury populaire',
    condition: 'Classer trois livres',
    line: 'Trois livres classés. Le Goncourt n’a qu’à bien se tenir.',
    reward: { kind: 'ribbon', id: 'sage' },
  },
  {
    id: 'quill',
    name: 'Plume',
    condition: 'Écrire dix notes',
    line: 'Dix notes. Vous annotez plus que votre prof de français.',
    reward: { kind: 'ribbon', id: 'gold' },
  },
  {
    id: 'bookworm',
    name: 'Rat de bibliothèque',
    condition: 'Terminer dix livres',
    line: 'Dix livres terminés. Votre étagère fait des envieux.',
    reward: { kind: 'edge', id: 'black' },
  },
  {
    id: 'hundredHours',
    name: 'Cent heures',
    condition: 'Lire cent heures au total',
    line: 'Cent heures de lecture. Votre canapé vous remercie.',
    reward: { kind: 'edge', id: 'gilded' },
  },
];

export function isAchievementId(value: unknown): value is AchievementId {
  return ACHIEVEMENTS.some((achievement) => achievement.id === value);
}
