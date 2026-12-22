import type { Db } from '../shared/db';
import { getSetting, setSetting } from '../shared/settings';
import { ACHIEVEMENTS, type Achievement, type AchievementId, isAchievementId } from './catalog';
import { computeUnlocked } from './compute';

/** Unreadable or unknown values count as never celebrated: at worst a sheet shows again. */
async function readCelebrated(db: Db): Promise<Set<AchievementId>> {
  const text = await getSetting(db, 'celebrated');
  let value: unknown = null;
  try {
    value = text === null ? null : JSON.parse(text);
  } catch {
    // Same as nothing stored.
  }
  return new Set(Array.isArray(value) ? value.filter(isAchievementId) : []);
}

/** Unlocked and not shown yet, in the order of the spec. */
export async function newlyUnlocked(db: Db, now: Date): Promise<Achievement[]> {
  const [unlocked, celebrated] = await Promise.all([computeUnlocked(db, now), readCelebrated(db)]);
  return ACHIEVEMENTS.filter(({ id }) => unlocked.has(id) && !celebrated.has(id));
}

/** Adds to those already celebrated: an achievement lost then won again is not shown twice. */
export async function markCelebrated(db: Db, ids: Iterable<AchievementId>): Promise<void> {
  const celebrated = await readCelebrated(db);
  for (const id of ids) celebrated.add(id);
  const ordered = ACHIEVEMENTS.map(({ id }) => id).filter((id) => celebrated.has(id));
  await setSetting(db, 'celebrated', JSON.stringify(ordered));
}

/** After an import: what the backup already reached is not celebrated again. */
export async function markAllCelebrated(db: Db, now: Date): Promise<void> {
  await markCelebrated(db, await computeUnlocked(db, now));
}
