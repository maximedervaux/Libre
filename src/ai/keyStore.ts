import * as SecureStore from 'expo-secure-store';
import type { Db } from '../shared/db';
import { getSetting, setSetting } from '../shared/settings';
import { isProviderId, type ProviderId } from './providers';

/** The system's vault (Keychain, Keystore); tests hand in a fake. */
export type Vault = {
  get: (name: string) => Promise<string | null>;
  set: (name: string, value: string) => Promise<void>;
  remove: (name: string) => Promise<void>;
};

// Never in iCloud's keychain nor in a backup of the phone: the key stays on this phone.
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export const secureVault: Vault = {
  get: (name) => SecureStore.getItemAsync(name, options),
  set: (name, value) => SecureStore.setItemAsync(name, value, options),
  remove: (name) => SecureStore.deleteItemAsync(name, options),
};

const KEY_NAME = 'libre.aiKey';

export type StoredKey = { provider: ProviderId; key: string; model: string | null };

/** The key as pasted, without the spaces and line breaks around it; null if it cannot be one. */
export function cleanKey(text: string): string | null {
  const key = text.trim();
  // Real keys are far longer; a short one would be shown whole by its last four characters.
  return key.length >= 12 && !/\s/.test(key) ? key : null;
}

/** Only once the key has been checked. The key goes to the vault; provider and model to `settings`. */
export async function saveKey(
  db: Db, provider: ProviderId, key: string, model: string, vault = secureVault,
): Promise<void> {
  await vault.set(KEY_NAME, key);
  await setSetting(db, 'aiModel', model);
  // Last: without it, nothing is read back, whatever failed before.
  await setSetting(db, 'aiProvider', provider);
}

export function saveModel(db: Db, model: string): Promise<void> {
  return setSetting(db, 'aiModel', model);
}

/** Null unless both a known provider and a key that could be one are there. */
export async function readKey(db: Db, vault = secureVault): Promise<StoredKey | null> {
  const provider = await getSetting(db, 'aiProvider');
  if (!isProviderId(provider)) return null;
  const stored = await vault.get(KEY_NAME);
  const key = stored === null ? null : cleanKey(stored);
  if (key === null) return null;
  return { provider, key, model: await getSetting(db, 'aiModel') };
}

/**
 * « Supprimer la clé » : the key, the provider and the model. The key first: if the vault fails,
 * the settings stay and the Profile keeps showing the key, instead of an empty form over a key
 * still stored.
 */
export async function deleteKey(db: Db, vault = secureVault): Promise<void> {
  await vault.remove(KEY_NAME);
  await setSetting(db, 'aiProvider', null);
  await setSetting(db, 'aiModel', null);
}
