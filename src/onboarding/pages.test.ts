import { accents, colors } from '../shared/theme';
import { contrast } from '../test/contrast';
import { PAGES } from './pages';

test('cinq pages, dans l’ordre et mot pour mot', () => {
  expect(PAGES.map(({ title, line }) => [title, line])).toEqual([
    ['Libre.', 'Le carnet de bord de vos livres papier.'],
    ['Scannez.', 'Un code-barres, et le livre apparaît.'],
    ['Lisez.', 'Lancez le minuteur, posez le téléphone.'],
    ['Classez. Débloquez.', 'Vos préférés en haut, des finitions pour vos livres.'],
    [
      'Tout reste chez vous.',
      'Pas de compte, pas de serveur, pas de pub. Seul le code-barres sort du téléphone.',
    ],
  ]);
  expect(PAGES.map(({ aside }) => aside)).toEqual([
    undefined, undefined, undefined, undefined,
    'Fait en France. Exportez vos données de temps en temps : c’est votre seule sauvegarde.',
  ]);
});

test('pêche, lavande, jaune beurre, sauge, puis pêche', () => {
  expect(PAGES.map(({ tone }) => tone)).toEqual(['peach', 'lavender', 'butter', 'sage', 'peach']);
});

test.each(PAGES)('« $title » se lit sur son fond', ({ tone }) => {
  expect(contrast(colors.ink, accents[tone])).toBeGreaterThanOrEqual(4.5);
});

test('un titre d’un seul mot tient sur une ligne : le couper serait illisible', () => {
  for (const { title, titleLines } of PAGES) expect(titleLines).toBe(title.includes(' ') ? 2 : 1);
});
