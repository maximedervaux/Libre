import { Platform } from 'react-native';

export const colors = {
  paper: '#F7F2E7',
  ink: '#1F1B16',
  muted: '#6B6257',
  rule: '#D9D0BF',
  danger: '#8C2F1B',
  /** Ink seen through a soft colour: the bars of the other days, at least 3:1 on any accent. */
  faded: '#776E65',
  /** From no reading, a cell barely darker than the paper, to an hour or more, burnt orange. */
  levels: ['#EBE3D3', '#F0C48E', '#E59A58', '#CC6A2C', '#9C4116'],
} as const;

/** Soft flat colours for a few cards and figures, always under ink text. One or two a screen. */
export const accents = {
  peach: '#F6C6A2',
  lavender: '#CEC8EE',
  butter: '#F4DF9C',
  sage: '#C6D7B6',
} as const;

export type Accent = keyof typeof accents;

/** The sunset of the moodboard: lavender melting into peach. */
export const sunset = `linear-gradient(160deg, ${accents.lavender} 0%, ${accents.peach} 100%)`;

/** On paper and on any accent: a veil of ink for the whole bar, the ink for how far it goes. */
export const progressColors = {
  track: `${colors.ink}26`, // 15 %
  fill: colors.ink,
  text: colors.ink,
} as const;

/** Told apart at a glance, even without colours: a tint and a dark badge, or grey on the paper. */
export const achievementColors = {
  unlocked: { tone: 'peach', text: colors.ink, badge: colors.ink, check: colors.paper },
  locked: { text: colors.muted },
} as const;

export const fonts = {
  serif: Platform.select({ ios: 'Georgia', default: 'serif' }),
  mono: Platform.select({ ios: 'Menlo', default: 'monospace' }),
} as const;

export const space = { s: 8, m: 16, l: 32 } as const;
