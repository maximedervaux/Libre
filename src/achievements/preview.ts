import { ACHIEVEMENTS, type Achievement, type AchievementId } from './catalog';

const SHOWN = 3;

/** What the profile shows: the last ones unlocked, in the order of the spec, or the first to unlock. */
export function previewAchievements(unlocked: Set<AchievementId>): {
  count: number;
  total: number;
  shown: Achievement[];
  next: Achievement | null;
} {
  const reached = ACHIEVEMENTS.filter(({ id }) => unlocked.has(id));
  return {
    count: reached.length,
    total: ACHIEVEMENTS.length,
    shown: reached.slice(-SHOWN),
    next: reached.length === 0 ? (ACHIEVEMENTS[0] ?? null) : null,
  };
}
