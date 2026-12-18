import { ACHIEVEMENTS, type AchievementId, type EdgeId, type RibbonId } from '../achievements/catalog';
import type { Db } from '../shared/db';
import { getSetting, setSetting } from '../shared/settings';

/** What every 3D book wears. Plain paper and no ribbon are the defaults, open to everyone. */
export type Finish = { edge: EdgeId | 'paper'; ribbon: RibbonId | 'none' };
export type FinishPart = keyof Finish;

export const DEFAULT_FINISH: Finish = { edge: 'paper', ribbon: 'none' };

const KEYS = { edge: 'finishEdge', ribbon: 'finishRibbon' } as const;

type Option<P extends FinishPart> = { id: Exclude<Finish[P], 'paper' | 'none'>; achievement: AchievementId };

/** The finishes an achievement gives, in the order of the catalog, with the achievement. */
export function finishOptions(part: 'edge'): Option<'edge'>[];
export function finishOptions(part: 'ribbon'): Option<'ribbon'>[];
export function finishOptions(part: FinishPart): Option<'edge'>[] | Option<'ribbon'>[] {
  const edges: Option<'edge'>[] = [];
  const ribbons: Option<'ribbon'>[] = [];
  for (const { id: achievement, reward } of ACHIEVEMENTS) {
    if (reward.kind === 'edge') edges.push({ id: reward.id, achievement });
    else ribbons.push({ id: reward.id, achievement });
  }
  return part === 'edge' ? edges : ribbons;
}

/**
 * The finish chosen on this phone. A choice no longer unlocked (after an import, say) or unknown
 * shows as the default; it stays stored, and comes back if its achievement does.
 */
export async function chosenFinish(db: Db, unlocked: Set<AchievementId>): Promise<Finish> {
  const [edge, ribbon] = await Promise.all([getSetting(db, KEYS.edge), getSetting(db, KEYS.ribbon)]);
  return {
    edge: owned(finishOptions('edge'), edge, unlocked) ?? DEFAULT_FINISH.edge,
    ribbon: owned(finishOptions('ribbon'), ribbon, unlocked) ?? DEFAULT_FINISH.ribbon,
  };
}

function owned<T extends string>(
  options: { id: T; achievement: AchievementId }[], stored: string | null, unlocked: Set<AchievementId>,
): T | undefined {
  return options.find(({ id, achievement }) => id === stored && unlocked.has(achievement))?.id;
}

/** The default removes the setting. */
export async function setFinish<P extends FinishPart>(db: Db, part: P, id: Finish[P]): Promise<void> {
  await setSetting(db, KEYS[part], id === DEFAULT_FINISH[part] ? null : id);
}

/** Same edge, same ribbon, same achievements unlocked: nothing for a book to redraw. */
export function sameWorn(
  a: { finish: Finish; unlocked: Set<AchievementId> },
  b: { finish: Finish; unlocked: Set<AchievementId> },
): boolean {
  if (a.finish.edge !== b.finish.edge || a.finish.ribbon !== b.finish.ribbon) return false;
  return a.unlocked.size === b.unlocked.size && [...a.unlocked].every((id) => b.unlocked.has(id));
}
