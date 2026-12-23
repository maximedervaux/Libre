import { contrast, luminance } from '../test/contrast';
import { accents, achievementColors, colors, progressColors } from './theme';

test('le contraste va de 1 à 21, dans les deux sens', () => {
  expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21);
  expect(contrast('#FFFFFF', '#000000')).toBeCloseTo(21);
  expect(contrast(colors.ink, colors.ink)).toBe(1);
});

test.each(['ink', 'muted', 'danger'] as const)('%s est lisible sur le papier', (name) => {
  expect(contrast(colors.paper, colors[name])).toBeGreaterThanOrEqual(4.5);
});

test.each(Object.keys(accents) as (keyof typeof accents)[])(
  'l’encre est lisible sur %s',
  (name) => {
    expect(contrast(colors.ink, accents[name])).toBeGreaterThanOrEqual(4.5);
  },
);

test('chaque nuance de la vue annuelle est plus foncée que la précédente', () => {
  const steps = colors.levels.map(luminance);
  steps.slice(1).forEach((step, i) => expect(step).toBeLessThan(steps[i]!));
  // The step from one cell to the next stays visible.
  colors.levels.slice(1).forEach((level, i) => {
    expect(contrast(level, colors.levels[i]!)).toBeGreaterThanOrEqual(1.2);
  });
});

test('les barres des autres jours restent visibles sur le dégradé, et distinctes de l’encre', () => {
  // The gradient runs from lavender to peach: its lightest point is one of the two.
  for (const accent of [accents.lavender, accents.peach]) {
    expect(contrast(colors.faded, accent)).toBeGreaterThanOrEqual(3);
  }
  expect(contrast(colors.faded, colors.ink)).toBeGreaterThanOrEqual(3);
});

test.each([['paper', colors.paper], ...Object.entries(accents)])(
  'progression sur %s : le rempli et le texte se voient',
  (_, background) => {
    expect(contrast(progressColors.fill, background)).toBeGreaterThanOrEqual(3);
    expect(contrast(progressColors.text, background)).toBeGreaterThanOrEqual(4.5);
  },
);

test('succès : textes et icônes lisibles, débloqué ou verrouillé', () => {
  const { unlocked, locked } = achievementColors;
  expect(contrast(unlocked.text, accents[unlocked.tone])).toBeGreaterThanOrEqual(4.5);
  expect(contrast(unlocked.check, unlocked.badge)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(locked.text, colors.paper)).toBeGreaterThanOrEqual(4.5);
});

test('succès : la carte et la pastille se détachent du papier, même en gris', () => {
  const { unlocked } = achievementColors;
  // The contrast ratio only knows luminance: what is left without colours.
  expect(contrast(accents[unlocked.tone], colors.paper)).toBeGreaterThanOrEqual(1.35);
  expect(contrast(unlocked.badge, accents[unlocked.tone])).toBeGreaterThanOrEqual(7);
});
