import type { Db } from '../shared/db';
import { getSetting, setSetting } from '../shared/settings';
import { openTestDb } from '../test/openTestDb';
import { cleanKey, deleteKey, readKey, saveKey, saveModel, type Vault } from './keyStore';

const KEY = 'sk-LIBREFAKE-0000-TEST9876';

function fakeVault(): Vault & { items: Map<string, string> } {
  const items = new Map<string, string>();
  return {
    items,
    get: async (name) => items.get(name) ?? null,
    set: async (name, value) => void items.set(name, value),
    remove: async (name) => void items.delete(name),
  };
}

let db: Db;
let vault: ReturnType<typeof fakeVault>;
beforeEach(async () => {
  db = await openTestDb();
  vault = fakeVault();
});

test('aucune clé : null', async () => {
  expect(await readKey(db, vault)).toBeNull();
});
test('la clé va au coffre, fournisseur et modèle aux réglages', async () => {
  await saveKey(db, 'openai', KEY, 'gpt-6', vault);
  expect(await readKey(db, vault)).toEqual({ provider: 'openai', key: KEY, model: 'gpt-6' });
  expect([...vault.items.values()]).toEqual([KEY]);
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings');
  expect(JSON.stringify(rows)).not.toContain(KEY);
});
test('changer de modèle', async () => {
  await saveKey(db, 'gemini', KEY, 'gemini-3-pro', vault);
  await saveModel(db, 'gemini-3-flash');
  expect((await readKey(db, vault))?.model).toBe('gemini-3-flash');
});
test('supprimer efface tout', async () => {
  await saveKey(db, 'anthropic', KEY, 'claude-opus-5-5', vault);
  await deleteKey(db, vault);
  expect(await readKey(db, vault)).toBeNull();
  expect(vault.items.size).toBe(0);
  expect(await getSetting(db, 'aiProvider')).toBeNull();
  expect(await getSetting(db, 'aiModel')).toBeNull();
});
test('coffre en échec : la clé reste montrée, pas un formulaire vide', async () => {
  await saveKey(db, 'anthropic', KEY, 'claude-opus-5-5', vault);
  vault.remove = () => Promise.reject(new Error('Keystore'));
  await expect(deleteKey(db, vault)).rejects.toThrow();
  expect(await getSetting(db, 'aiProvider')).toBe('anthropic');
  expect(await readKey(db, vault)).toEqual({ provider: 'anthropic', key: KEY, model: 'claude-opus-5-5' });
});
test('coffre vidé puis en échec : aucune clé utilisable n’est rapportée', async () => {
  await saveKey(db, 'anthropic', KEY, 'claude-opus-5-5', vault);
  vault.remove = async (name) => {
    vault.items.delete(name);
    throw new Error('Keystore');
  };
  await expect(deleteKey(db, vault)).rejects.toThrow();
  expect(await readKey(db, vault)).toBeNull();
});
test('ce qui est lu est vérifié', async () => {
  await saveKey(db, 'anthropic', KEY, 'claude-opus-5-5', vault);
  await setSetting(db, 'aiProvider', 'mistral');
  expect(await readKey(db, vault)).toBeNull();
  await setSetting(db, 'aiProvider', 'anthropic');
  vault.items.clear();
  expect(await readKey(db, vault)).toBeNull();
  vault.items.set('libre.aiKey', 'court');
  expect(await readKey(db, vault)).toBeNull();
});
test('une clé collée perd ses espaces autour ; trop courte ou coupée, elle est refusée', () => {
  expect(cleanKey(`  ${KEY}\n`)).toBe(KEY);
  expect(cleanKey('sk-123')).toBeNull();
  expect(cleanKey('sk-LIBRE FAKE-0000-TEST')).toBeNull();
  expect(cleanKey('')).toBeNull();
});
