import { type Face, faceTransform } from '../book3d/faceTransform';
import { bookBox, pageAt, stripHeight, swing } from './layout';
import { DURATIONS, poseAt } from './poses';

test('la page courante est la plus proche, jamais hors des cinq', () => {
  expect([0, 194, 196, 390, 1560].map((x) => pageAt(x, 390))).toEqual([0, 0, 1, 1, 4]);
  expect(pageAt(-80, 390)).toBe(0);
  expect(pageAt(9000, 390)).toBe(4);
});

test('avant la première mesure, la largeur est nulle : première page', () => {
  expect(pageAt(0, 0)).toBe(0);
});

test('le livre se penche entre deux pages, et se tient droit à l’arrêt', () => {
  for (const x of [0, 390, 1560]) expect(swing(x, 390)).toBeCloseTo(0);
  expect(swing(195, 390)).toBeGreaterThan(0.2);
  expect(swing(0, 0)).toBe(0);
  // No jump where the current page changes.
  expect(swing(194.9, 390)).toBeCloseTo(swing(195.1, 390), 3);
});

/** What the book covers during a whole demo, drawn `drawn` points tall, against its height. */
function reach(page: number, drawn: number) {
  const width = drawn * 0.66;
  const thickness = drawn * 0.15;
  const all = { left: 0, right: 0, top: 0, bottom: 0 };
  const end = DURATIONS[page]!;
  for (let t = 0; t <= end + 20; t += 20) {
    const { turn, open, x, y, scale, ribbon } = poseAt(page, t);
    const pose = { width, thickness, rotateX: 0.15, rotateY: turn, distance: 900, open };
    const add = (face: Face, px: number, py: number) => {
      const m = faceTransform(face, pose, true).matrix;
      const w = px * m[3] + py * m[7] + m[15];
      const across = ((px * m[0] + py * m[4] + m[12]) / w / drawn) * scale + x;
      const down = ((px * m[1] + py * m[5] + m[13]) / w / drawn) * scale + y;
      all.left = Math.min(all.left, across);
      all.right = Math.max(all.right, across);
      all.top = Math.min(all.top, down);
      all.bottom = Math.max(all.bottom, down);
    };
    for (const face of ['front', 'back', 'spine', 'pages', 'page'] as const) {
      const half = (face === 'spine' || face === 'pages' ? thickness : width) / 2 + 0.5;
      for (const px of [-half, half]) for (const py of [-drawn / 2, drawn / 2]) add(face, px, py);
    }
    // The end of the ribbon, which hangs by 8 % and starts 4 % higher (Ribbon).
    if (ribbon > 0) add('ribbon', width * 0.3, drawn * (0.46 + 0.12 * ribbon));
  }
  return all;
}

test.each([
  ['petit écran, grande police', 320, [85, 85, 85, 85, 85]],
  ['petit écran', 320, [290, 317, 290, 236, 85]],
  ['iPhone', 390, [440, 497, 480, 411, 279]],
  ['iPhone, toutes les scènes hautes', 390, [480, 480, 480, 480, 480]],
  ['tablette', 834, [800, 800, 800, 800, 600]],
])('%s : le livre tient dans sa scène, au-dessus de sa démo, du début à la fin', (_, width, stages) => {
  const boxes = stages.map((height, page) => bookBox({ y: 90, height }, page, width));
  // Drawn once at its largest, then scaled down: the perspective is the one of that size.
  const drawn = Math.max(...boxes.map(({ height }) => height));
  boxes.forEach(({ center, height }, page) => {
    const stage = stages[page]!;
    const { left, right, top, bottom } = reach(page, drawn);
    expect(center + top * height).toBeGreaterThanOrEqual(90);
    expect(center + bottom * height).toBeLessThanOrEqual(90 + stage - stripHeight(page, stage));
    expect(width / 2 + left * height).toBeGreaterThanOrEqual(8);
    expect(width / 2 + right * height).toBeLessThanOrEqual(width - 8);
    expect(height).toBeGreaterThan(40);
  });
});
