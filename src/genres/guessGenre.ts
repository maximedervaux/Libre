import { normalizeText } from '../shared/text';

export const DEFAULT_GENRES = [
  'Roman', 'Science-fiction', 'Fantasy', 'Policier', 'Horreur', 'BD et manga',
  'Jeunesse', 'Poésie', 'Théâtre', 'Biographie', 'Essai',
] as const;

type Rule = { genre: string; pattern: RegExp };

const SPECIFIC: Rule[] = [
  { genre: 'BD et manga', pattern: /comic|graphic novel|manga|bandes? dessinee/ },
  { genre: 'Théâtre', pattern: /\bdrama\b|theat(er|re)|\bplays\b|tragedies/ },
  { genre: 'Poésie', pattern: /poetry|poesie|\bpoems\b/ },
  { genre: 'Science-fiction', pattern: /science[- ]fiction/ },
  { genre: 'Fantasy', pattern: /fantasy|fantastique|\bmagic\b|wizards/ },
  { genre: 'Horreur', pattern: /horror|horreur/ },
  { genre: 'Policier', pattern: /detective|mystery|crime|police|polar|thriller|policier|suspense/ },
];

const BROAD: Rule[] = [
  { genre: 'Biographie', pattern: /biograph|memoir/ },
  { genre: 'Jeunesse', pattern: /juvenile|children|jeunesse/ },
  { genre: 'Roman', pattern: /fiction|novel|roman/ },
  { genre: 'Essai', pattern: /histor|histoire|philosoph|politic|essay|sociolog|science|psycholog|feminis/ },
];

function count(subjects: string[], rule: Rule): number {
  return subjects.filter((subject) => rule.pattern.test(subject)).length;
}

/** Open Library subjects are noisy: a genre needs enough matching subjects to win. */
export function guessGenre(subjects: string[]): string | null {
  const normalized = subjects.map(normalizeText);
  const total = normalized.length;

  const specificThreshold = Math.max(2, total * 0.12);
  let best: { genre: string; hits: number } | null = null;
  for (const rule of SPECIFIC) {
    const hits = count(normalized, rule);
    if (hits >= specificThreshold && (best === null || hits > best.hits)) best = { genre: rule.genre, hits };
  }
  if (best !== null) return best.genre;

  const broadThreshold = Math.max(1, total * 0.1);
  const broad = BROAD.find((rule) => count(normalized, rule) >= broadThreshold);
  return broad?.genre ?? null;
}
