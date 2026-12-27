import { toLocalDate } from '../shared/dates';
import type { Db } from '../shared/db';
import { isRecord } from '../shared/guards';
import { getSetting, setSetting } from '../shared/settings';

const NEW_ITEMS = 20;
const SNOOZE_DAYS = 30;
const DAY_MS = 86_400_000;

/** Books, readings and notes: what a lost phone would take away. */
async function librarySize(db: Db): Promise<number> {
  const row = await db.getFirstAsync<{ total: number }>(
    `SELECT (SELECT COUNT(*) FROM books) + (SELECT COUNT(*) FROM readings)
       + (SELECT COUNT(*) FROM notes) AS total`,
  );
  return row?.total ?? 0;
}

/** Call once a backup is out. A failure here must not fail the backup: the caller swallows it. */
export async function markBackedUp(db: Db, now: Date): Promise<void> {
  const size = await librarySize(db);
  await setSetting(db, 'lastBackup', JSON.stringify({ at: now.toISOString(), size }));
}

export function snoozeReminder(db: Db, now: Date): Promise<void> {
  return setSetting(db, 'backupSnoozed', now.toISOString());
}

/** Never throws on a damaged setting: it means « never saved ». */
async function readLastBackup(db: Db): Promise<{ at: Date; size: number } | null> {
  try {
    const raw = await getSetting(db, 'lastBackup');
    const value: unknown = raw === null ? null : JSON.parse(raw);
    if (!isRecord(value) || typeof value.at !== 'string' || typeof value.size !== 'number') {
      return null;
    }
    const at = new Date(value.at);
    return Number.isNaN(at.getTime()) || !Number.isFinite(value.size) ? null : { at, size: value.size };
  } catch {
    return null;
  }
}

/** Hidden for 30 days; a snooze dated in the future (clock set back) does not hide anything. */
async function isSnoozed(db: Db, now: Date): Promise<boolean> {
  const raw = await getSetting(db, 'backupSnoozed');
  const since = raw === null ? Number.NaN : new Date(raw).getTime();
  const elapsed = now.getTime() - since;
  return elapsed >= 0 && elapsed < SNOOZE_DAYS * DAY_MS;
}

/** `null`: show nothing. `last`: local day of the last backup, `null` if none is known. */
export async function backupReminder(db: Db, now: Date): Promise<{ last: string | null } | null> {
  const [size, last, snoozed] = await Promise.all([
    librarySize(db), readLastBackup(db), isSnoozed(db, now),
  ]);
  if (snoozed || size - (last?.size ?? 0) < NEW_ITEMS) return null;
  return { last: last ? toLocalDate(last.at) : null };
}
