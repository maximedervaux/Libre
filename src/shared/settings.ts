import type { Db } from './db';

/** Preferences of this device. They stay out of the backup, and an import leaves them alone. */
export type SettingKey =
  | 'onboarded'
  | 'celebrated'
  | 'finishEdge'
  | 'finishRibbon'
  | 'progressMode'
  | 'dyslexicFont'
  | 'newsSeen'
  | 'notificationsAsked'
  | 'lockScreenPresses'
  | 'coversAfter'
  | 'lastBackup'
  | 'backupSnoozed';

export async function getSetting(db: Db, key: SettingKey): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?', key,
  );
  return row?.value ?? null;
}

/** `null` removes the key. */
export async function setSetting(db: Db, key: SettingKey, value: string | null): Promise<void> {
  if (value === null) {
    await db.runAsync('DELETE FROM settings WHERE key = ?', key);
    return;
  }
  await db.runAsync(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
    key, value,
  );
}
