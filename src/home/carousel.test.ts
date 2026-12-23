import { CARD_GAP, carouselLayout, dotsFit } from './carousel';

test('un seul livre : une carte pleine largeur, sans défilement', () => {
  expect(carouselLayout(400, 16, 1)).toEqual({
    cardWidth: 368, interval: 368 + CARD_GAP, offsets: [0],
  });
});

test('plusieurs livres : la carte suivante dépasse, chaque arrêt cale une carte au bord', () => {
  const { cardWidth, interval, offsets } = carouselLayout(400, 16, 3);
  expect(cardWidth).toBe(313);
  expect(cardWidth).toBeLessThan(368);
  expect(offsets.slice(0, 2)).toEqual([0, interval]);
});

test('le dernier arrêt est la fin du carrousel, sans vide après la dernière carte', () => {
  for (const count of [2, 3, 5, 23]) {
    const { cardWidth, offsets } = carouselLayout(400, 16, count);
    const content = 2 * 16 + count * cardWidth + (count - 1) * CARD_GAP;
    expect(offsets.at(-1)).toBe(content - 400);
    // Strictly increasing: each stop is a distinct card.
    offsets.slice(1).forEach((offset, index) => expect(offset).toBeGreaterThan(offsets[index]!));
  }
});

test('une vingtaine de livres en cours : les points tiennent, vingt-neuf sur un petit écran non', () => {
  const sizes = { dot: 6, active: 18, gap: 4 };
  expect(dotsFit(23, 320 - 32, sizes)).toBe(true);
  expect(dotsFit(28, 288, sizes)).toBe(true); // 27 × 10 + 18 = 288
  expect(dotsFit(29, 288, sizes)).toBe(false);
});
