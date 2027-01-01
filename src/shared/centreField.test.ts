import { centreField } from './centreField';

const view = { top: 100, bottom: 500 };

test('un champ caché par le clavier remonte au milieu', () => {
  expect(centreField({ top: 680, bottom: 720 }, view, 50)).toBe(450);
});

test('un champ trop haut redescend au milieu', () => {
  expect(centreField({ top: 80, bottom: 120 }, view, 300)).toBe(100);
});

test('un champ du début de l’écran ne tire pas la page au-delà de son début', () => {
  expect(centreField({ top: 120, bottom: 160 }, view, 20)).toBe(0);
});

test('un champ plus haut que la place libre : son milieu ne dit rien du curseur', () => {
  expect(centreField({ top: 0, bottom: 401 }, view, 0)).toBeNull();
  expect(centreField({ top: 200, bottom: 600 }, view, 0)).toBe(100);
});
