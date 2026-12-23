import { isSeen, keptInstants, pageAt } from './clock';

test('la page courante est la plus proche, jamais hors des cinq', () => {
  expect([0, 194, 196, 390, 1560].map((x) => pageAt(x, 390))).toEqual([0, 0, 1, 1, 4]);
  expect(pageAt(-80, 390)).toBe(0);
  expect(pageAt(9000, 390)).toBe(4);
});

test('avant la première mesure, la largeur est nulle : première page', () => {
  expect(pageAt(0, 0)).toBe(0);
});

test('une page se voit tant qu’elle n’a pas quitté l’écran, au point près', () => {
  expect([0, 1, 2].map((index) => isSeen(index, 0.5))).toEqual([true, true, false]);
  expect([0, 1, 2].map((index) => isSeen(index, 1))).toEqual([false, true, false]);
  // Phones round where they stop: a sliver of a page is not a page.
  expect(isSeen(0, 0.9995)).toBe(false);
  expect(isSeen(2, 1.0005)).toBe(false);
});

describe('l’instant de chaque page', () => {
  /** Follows a finger as `useDemo` does: `ms` go by at each position. */
  function swipe(positions: number[], ms: number, durations = [2000, 2000, 2000, 2000, 2000]) {
    let [page, clock] = [-1, 0];
    let kept: readonly number[] = [0, 0, 0, 0, 0];
    return positions.map((position) => {
      const next = pageAt(position * 390, 390);
      const before = page < 0 ? kept : kept.map((t, i) => (i === page ? clock : t));
      kept = keptInstants(kept, next === page ? -1 : page, clock, position);
      if (next !== page) clock = kept[next]!;
      page = next;
      const now = kept.map((t, i) => (i === page ? clock : t));
      clock = Math.min(durations[page]!, clock + ms);
      return { page, now, before, position };
    });
  }
  const between = (from: number, to: number, steps = 20) =>
    Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps);

  test.each([
    ['aller, retour', [...between(0, 1), ...between(1, 0)]],
    ['demi-tour après la moitié', [...between(0, 0.7), ...between(0.7, 0)]],
    ['glissement rapide jusqu’au bout, puis retour', [...between(0, 4, 9), ...between(4, 0, 9)]],
    ['« Passer »', between(0, 4, 24)],
    ['saut sans animation', [0, 0, 4, 4, 3, 3, 0]],
  ])('%s : aucune scène ne saute sous les yeux', (_, positions) => {
    for (const { now, before, position } of swipe(positions, 16)) {
      now.forEach((t, index) => {
        // What is on screen goes on from where it was. The rest may start over.
        if (isSeen(index, position)) expect(t).toBe(before[index]);
      });
    }
  });

  test('une page quittée des yeux rejoue sa démo depuis le début', () => {
    const steps = swipe([...between(0, 1), ...between(1, 0)], 100);
    const back = steps.findLastIndex(({ page }) => page === 1) + 1;
    expect(steps[back]!.page).toBe(0);
    expect(steps[back]!.now[0]).toBe(0);
  });

  test('un demi-tour reprend la démo où elle en était', () => {
    const steps = swipe([...between(0, 0.7), ...between(0.7, 0)], 50);
    const back = steps.findLastIndex(({ page }) => page === 1) + 1;
    expect(steps[back]!.now[0]).toBeGreaterThan(0);
  });

  test('rien n’a changé : la même liste, rien à redessiner', () => {
    const kept = [0, 0, 0, 0, 0];
    expect(keptInstants(kept, -1, 500, 0.2)).toBe(kept);
  });
});
