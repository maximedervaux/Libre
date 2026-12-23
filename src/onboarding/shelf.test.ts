import { accents, colors } from '../shared/theme';
import { LEAN, LIFT, shelfLayout, SPINES } from './shelf';
import { spineAt, DURATIONS } from './timing';

const SCREENS = [
  ['320 × 568', 320, 85],
  ['320 × 568, un bouton de plus', 320, 60],
  ['iPhone', 390, 279],
  ['iPhone, un bouton de plus', 390, 200],
  ['tablette', 834, 600],
] as const;

test.each(SCREENS)('%s : les livres tiennent sur l’étagère, et l’étagère dans la scène', (_, width, stage) => {
  const { tallest, bottom, left, length, spines } = shelfLayout(stage, width);
  expect(left).toBeGreaterThanOrEqual(16);
  expect(left + length).toBeLessThanOrEqual(width - 16);
  expect(bottom).toBeGreaterThanOrEqual(0);
  expect(tallest).toBeGreaterThan(30);
  // A book comes from a little higher: still in the stage.
  expect(bottom + tallest * (1 + LIFT)).toBeLessThanOrEqual(stage);
  spines.forEach((spine, i) => {
    expect(spine.left).toBeGreaterThanOrEqual(0);
    expect(spine.left + spine.width).toBeLessThanOrEqual(length);
    const before = spines[i - 1];
    if (before) expect(spine.left).toBeGreaterThanOrEqual(before.left + before.width);
  });
});

test('le dernier livre s’appuie juste contre son voisin, sans le traverser', () => {
  const { spines } = shelfLayout(279, 390);
  const [neighbour, last] = spines.slice(-2);
  const top = last!.left - last!.height * Math.sin(LEAN);
  expect(top).toBeGreaterThanOrEqual(neighbour!.left + neighbour!.width);
  expect(top - (neighbour!.left + neighbour!.width)).toBeLessThan(1.5);
  expect(last!.height * Math.cos(LEAN)).toBeLessThan(neighbour!.height);
  expect(spineAt(spines.length - 1, DURATIONS[4]).lean).toBe(1);
});

test('deux dos voisins n’ont pas la même couleur, et aucun ne disparaît sur la page', () => {
  SPINES.forEach(({ color }, i) => {
    expect(color).not.toBe(accents.peach);
    expect(color).not.toBe(SPINES[i - 1]?.color);
  });
  expect(SPINES.some(({ color }) => color === colors.ink)).toBe(true);
});
