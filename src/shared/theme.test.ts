import { colors } from './theme';

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

test.each(['ink', 'muted', 'danger'] as const)('%s est lisible sur le papier', (name) => {
  const ratio = (luminance(colors.paper) + 0.05) / (luminance(colors[name]) + 0.05);
  expect(ratio).toBeGreaterThanOrEqual(4.5);
});
