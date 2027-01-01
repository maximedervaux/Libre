import { FIRST_STEPS } from './firstSteps';
import { LONG_RUN } from './longRun';

/** Bookmark ribbons a reader can unlock. « Aucun » is the default and needs no id. */
export type RibbonId =
  | 'red' | 'tricolor' | 'midnight' | 'sage' | 'gold'
  | 'notebook' | 'sailor' | 'ember' | 'mint' | 'copper'
  | 'pink' | 'seasons' | 'academy' | 'corgi' | 'imperial';
/** Page edges a reader can unlock. Plain paper is the default and needs no id. */
export type EdgeId =
  | 'marbled' | 'blue' | 'black' | 'gilded'
  | 'gingham' | 'dawn' | 'mist' | 'brick' | 'wood' | 'rainbow'
  | 'forest' | 'violet' | 'starry' | 'silver' | 'opal';

export type Reward = { kind: 'ribbon'; id: RibbonId } | { kind: 'edge'; id: EdgeId };

export type AchievementId =
  | 'firstPage'
  | 'margin'
  | 'cocorico'
  | 'lunchBreak'
  | 'earlyBird'
  | 'nightOwl'
  | 'weekend'
  | 'twoHours'
  | 'lastWord'
  | 'shortBook'
  | 'noGrudge'
  | 'sevenDays'
  | 'jury'
  | 'tenHours'
  | 'brick'
  | 'quill'
  | 'faithful'
  | 'shelf'
  | 'eclectic'
  | 'bookworm'
  | 'twelveBooks'
  | 'thirtyDays'
  | 'critic'
  | 'chronicler'
  | 'bibliovore'
  | 'hundredHours'
  | 'hundredDays'
  | 'library'
  | 'fiveHundredHours'
  | 'hundredBooks';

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
  notebook: 'Ruban cahier',
  sailor: 'Ruban marinière',
  ember: 'Ruban braise',
  mint: 'Ruban menthe',
  copper: 'Ruban cuivre',
  pink: 'Ruban rose',
  seasons: 'Ruban quatre saisons',
  academy: 'Ruban académie',
  corgi: 'Ruban corgi',
  imperial: 'Ruban impérial',
  gingham: 'Tranche vichy',
  dawn: 'Tranche aurore',
  mist: 'Tranche brume',
  brick: 'Tranche brique',
  wood: 'Tranche bois',
  rainbow: 'Tranche arc-en-ciel',
  forest: 'Tranche forêt',
  violet: 'Tranche violette',
  starry: 'Tranche étoilée',
  silver: 'Tranche argentée',
  opal: 'Tranche opale',
};

/** The table of the spec, section 11, word for word and in its order: the easiest first. */
export const ACHIEVEMENTS: readonly Achievement[] = [...FIRST_STEPS, ...LONG_RUN];

export function isAchievementId(value: unknown): value is AchievementId {
  return ACHIEVEMENTS.some((achievement) => achievement.id === value);
}
