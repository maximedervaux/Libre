import { openTestDb } from '../test/openTestDb';
import type { Db } from '../shared/db';
import { getSetting, setSetting } from '../shared/settings';
import { completeOnboarding, markNewsSeen, newsOf, unseenNews } from './news';

const phone = { version: '1.2.0', os: 'android' };

let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

test('venu de la 1.1.0, qui ne connaît pas ce réglage : les nouveautés, une seule fois', async () => {
  await setSetting(db, 'onboarded', '1');
  expect(await unseenNews(db, phone)).toEqual(newsOf(phone));
  await markNewsSeen(db, phone);
  expect(await unseenNews(db, phone)).toEqual([]);
});

test('première installation : rien, ni au premier lancement ni après', async () => {
  expect(await unseenNews(db, phone)).toEqual([]);
  await completeOnboarding(db, phone);
  expect(await getSetting(db, 'onboarded')).toBe('1');
  expect(await unseenNews(db, phone)).toEqual([]);
});

test('revoir la présentation ne fait pas perdre des nouveautés pas encore vues', async () => {
  await setSetting(db, 'onboarded', '1');
  await completeOnboarding(db, phone);
  expect(await unseenNews(db, phone)).toEqual(newsOf(phone));
});

test('nouveautés vues dans une autre version : celles de la version installée se montrent', async () => {
  await setSetting(db, 'onboarded', '1');
  await setSetting(db, 'newsSeen', '1.1.0');
  expect(await unseenNews(db, phone)).toEqual(newsOf(phone));
});

test.each(['1.1.0', '9.9.9', 'toString', null])('version %s, sans nouveautés écrites : rien', async (version) => {
  await setSetting(db, 'onboarded', '1');
  expect(await unseenNews(db, { ...phone, version })).toEqual([]);
});

test('l’écran verrouillé n’est annoncé que sur Android', () => {
  const locked = (os: string) => newsOf({ version: '1.2.0', os }).filter((line) => /verrouillé/.test(line));
  expect(locked('android')).toHaveLength(1);
  expect(locked('ios')).toEqual([]);
});

test.each(['1.2.0', '1.3.0', '1.4.0', '1.5.0', '1.6.0', '1.7.0'])('la %s tient en quatre ou cinq lignes courtes', (version) => {
  for (const os of ['android', 'ios']) {
    const lines = newsOf({ version, os });
    expect(lines.length).toBeGreaterThanOrEqual(4);
    expect(lines.length).toBeLessThanOrEqual(5);
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(80);
  }
});

test('la 1.4.0 dit les mêmes choses sur Android et sur iOS', () => {
  const lines = [
    'Vos photos de couverture sont maintenant dans la sauvegarde.',
    'À l’import, elles retrouvent leur livre, même sur un autre téléphone.',
    'L’accueil vous rappelle de sauvegarder, sans insister.',
    'Vos anciennes sauvegardes s’importent toujours.',
  ];
  expect(newsOf({ version: '1.4.0', os: 'ios' })).toEqual(lines);
  expect(newsOf({ version: '1.4.0', os: 'android' })).toEqual(lines);
});

test('la 1.5.0 dit les mêmes choses sur Android et sur iOS', () => {
  const lines = [
    'Touchez votre page pour la changer : plus besoin d’écrire une note.',
    'Vos notes sans texte ont été retirées, votre page est conservée.',
    'L’état d’un livre tient sur une seule ligne.',
    'Un Profil plus court, et un écran Réglages pour le reste.',
  ];
  expect(newsOf({ version: '1.5.0', os: 'ios' })).toEqual(lines);
  expect(newsOf({ version: '1.5.0', os: 'android' })).toEqual(lines);
});

test('la 1.6.0 dit les mêmes choses sur Android et sur iOS', () => {
  const lines = [
    'Libre a une nouvelle icône : un corgi plongé dans son livre.',
    'La police adaptée à la dyslexie change : plus douce, plus discrète.',
    'Un souci ? « Signaler un problème » vous attend dans les Réglages.',
    'Vous relisez l’e-mail avant l’envoi : rien ne part tout seul.',
  ];
  expect(newsOf({ version: '1.6.0', os: 'ios' })).toEqual(lines);
  expect(newsOf({ version: '1.6.0', os: 'android' })).toEqual(lines);
});

test('la 1.7.0 dit les mêmes choses sur Android et sur iOS', () => {
  const lines = [
    'Trente succès à débloquer, dont vingt et un nouveaux.',
    'Chacun offre sa finition : tranche arc-en-ciel, ruban corgi…',
    '« Essayer » montre tout de suite la finition sur votre livre.',
    'Quand le clavier s’ouvre, le champ où vous écrivez reste bien visible.',
  ];
  expect(newsOf({ version: '1.7.0', os: 'ios' })).toEqual(lines);
  expect(newsOf({ version: '1.7.0', os: 'android' })).toEqual(lines);
});
