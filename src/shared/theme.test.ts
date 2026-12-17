import { accents, colors } from './theme';

/** WCAG contrast ratio of two `#RRGGBB` colours, from 1 to 21. */
function contrast(a: string, b: string) {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter! + 0.05) / (darker! + 0.05);
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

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
