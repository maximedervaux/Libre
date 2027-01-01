import { ACHIEVEMENTS, type AchievementId } from './catalog';
import { previewAchievements } from './preview';

function preview(...unlocked: AchievementId[]) {
  const { shown, next, ...counts } = previewAchievements(new Set(unlocked));
  return { ...counts, shown: shown.map(({ id }) => id), next: next?.id ?? null };
}

test('rien de débloqué : le premier à débloquer, « Première page »', () => {
  expect(preview()).toEqual({ count: 0, total: 30, shown: [], next: 'firstPage' });
  expect(previewAchievements(new Set()).next).toMatchObject({
    name: 'Première page',
    condition: 'Ajouter un premier livre',
  });
});

test('deux débloqués : les deux, et rien à débloquer en plus', () => {
  expect(preview('firstPage', 'lastWord')).toEqual({
    count: 2, total: 30, shown: ['firstPage', 'lastWord'], next: null,
  });
});

test('cinq débloqués : les trois derniers du tableau, quel que soit l’ordre reçu', () => {
  expect(preview('hundredHours', 'jury', 'firstPage', 'quill', 'cocorico')).toEqual({
    count: 5, total: 30, shown: ['jury', 'quill', 'hundredHours'], next: null,
  });
});

test('« Première page » perdue mais un autre succès gardé : pas de succès verrouillé montré', () => {
  expect(preview('quill')).toEqual({ count: 1, total: 30, shown: ['quill'], next: null });
});

test('tous débloqués : les trois derniers du tableau', () => {
  expect(preview(...ACHIEVEMENTS.map(({ id }) => id))).toEqual({
    count: 30, total: 30, shown: ['library', 'fiveHundredHours', 'hundredBooks'], next: null,
  });
});
