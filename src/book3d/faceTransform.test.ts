import { faceTransform, type Face, type Pose } from './faceTransform';

const pose: Pose = { width: 150, thickness: 34, rotateX: 0.15, rotateY: 0.6, distance: 900 };
const project = (face: Face, x: number, y: number, flatten = false) => {
  const m = faceTransform(face, pose, flatten).matrix;
  const w = x * m[3] + y * m[7] + m[15];
  return [(x * m[0] + y * m[4] + m[12]) / w, (x * m[1] + y * m[5] + m[13]) / w] as const;
};
const visible = (rotateY: number) =>
  (['front', 'back', 'spine', 'pages'] as const)
    .filter((face) => faceTransform(face, { ...pose, rotateX: 0, rotateY }, false).visible);

test.each([-114, 114])('les faces se touchent sans jour (y = %i)', (y) => {
  for (const [a, b] of [
    [project('front', -75, y), project('spine', 17, y)],
    [project('front', 75, y), project('pages', -17, y)],
  ] as const) {
    expect(a[0]).toBeCloseTo(b[0]);
    expect(a[1]).toBeCloseTo(b[1]);
  }
});
test('seules les faces tournées vers l’écran sont visibles', () => {
  expect(visible(0)).toEqual(['front']);
  expect(visible(0.6)).toEqual(['front', 'spine']);
  expect(visible(-0.6)).toEqual(['front', 'pages']);
  expect(visible(Math.PI)).toEqual(['back']);
});
test('aplatir retire la profondeur sans changer l’image', () => {
  expect(project('front', 40, 80, true)).toEqual(project('front', 40, 80));
  const { matrix } = faceTransform('front', pose, true);
  expect([matrix[2], matrix[6], matrix[10], matrix[14]]).toEqual([0, 0, 1, 0]);
});
test('le ruban, à mi-épaisseur, se voit des deux côtés et reste sous la couverture', () => {
  for (const rotateY of [0, 0.6, -0.6, Math.PI]) {
    expect(faceTransform('ribbon', { ...pose, rotateY }, false).visible).toBe(true);
  }
  // Seen from the front without tilt, it lines up with the cover's bottom edge.
  const flat = { ...pose, rotateX: 0, rotateY: 0 };
  const m = faceTransform('ribbon', flat, false).matrix;
  const f = faceTransform('front', flat, false).matrix;
  expect(m[12] / m[15]).toBeCloseTo(f[12] / f[15]);
  expect(m[13]).toBeCloseTo(f[13]);
});

describe('couverture ouverte', () => {
  const opened = (open: number, rotateY = 0.2): Pose => ({ ...pose, rotateX: 0.15, rotateY, open });
  /** What a phone draws for a point of a face: iOS multiplies the matrix, Android rebuilds it. */
  const ios = (face: Face, p: Pose, x: number, y: number) => {
    const m = faceTransform(face, p, true).matrix;
    const w = x * m[3] + y * m[7] + m[15];
    return [(x * m[0] + y * m[4] + m[12]) / w, (x * m[1] + y * m[5] + m[13]) / w] as const;
  };
  // Scale, rotation and camera around the centre of the view, then a flat move (BaseViewManager).
  const android = (face: Face, p: Pose, x: number, y: number) => {
    const m = faceTransform(face, p, false).matrix;
    const s = m[15];
    const depth = 1 - (x * m[2] + y * m[6]) / s / p.distance;
    return [
      (x * m[0] + y * m[4]) / s / depth + m[12] / s,
      (x * m[1] + y * m[5]) / s / depth + m[13] / s,
    ] as const;
  };

  test('fermée, rien ne change et l’intérieur est caché', () => {
    expect(faceTransform('front', opened(0), false)).toEqual(
      faceTransform('front', { ...pose, rotateX: 0.15, rotateY: 0.2 }, false),
    );
    expect(faceTransform('page', opened(0), false).visible).toBe(false);
    expect(faceTransform('inside', opened(0), false).visible).toBe(false);
  });

  test.each([0.4, 1.2, 1.9, 2.5])('elle tourne autour du dos, sans s’en détacher (%f rad)', (open) => {
    const [spineX, spineY] = ios('page', opened(open), -75, 0);
    const [hingeX, hingeY] = ios('front', opened(open), -75, 0);
    expect(hingeX).toBeCloseTo(spineX);
    expect(hingeY).toBeCloseTo(spineY);
    // Android draws its own way: within a point of the page.
    const page = android('page', opened(open), -75, 0);
    const front = android('front', opened(open), -75, 0);
    const inside = android('inside', opened(open), 75, 0);
    expect(Math.abs(front[0] - page[0])).toBeLessThan(1);
    expect(Math.abs(inside[0] - page[0])).toBeLessThan(1);
  });

  // The size on a phone. The page, itself drawn by Android's camera, moves by a point or two.
  test.each([0.4, 1.2, 2.5])('Android : les coins de la charnière restent sur le dos (%f rad)', (open) => {
    const size = { width: 317 * 0.66, thickness: 317 * 0.15 };
    const p: Pose = { ...opened(open), ...size };
    const x = size.width / 2;
    for (const y of [-317 / 2, 0, 317 / 2]) {
      const spine = ios('page', p, -x, y);
      for (const corner of [android('front', p, -x, y), android('inside', p, x, y)]) {
        // Under a point, less than the black border of the endpaper.
        expect(Math.hypot(corner[0] - spine[0], corner[1] - spine[1])).toBeLessThan(1);
      }
      const page = android('page', p, -x, y);
      expect(Math.hypot(page[0] - spine[0], page[1] - spine[1])).toBeLessThan(2);
    }
  });

  test('ouverte, on voit la première page et l’envers de la couverture, plus l’avant', () => {
    expect(faceTransform('page', opened(2.5), false).visible).toBe(true);
    expect(faceTransform('inside', opened(2.5), false).visible).toBe(true);
    expect(faceTransform('front', opened(2.5), false).visible).toBe(false);
    // Barely open, still its outside.
    expect(faceTransform('front', opened(0.3), false).visible).toBe(true);
    expect(faceTransform('inside', opened(0.3), false).visible).toBe(false);
  });

  test('de dos, la première page est cachée', () => {
    expect(faceTransform('page', opened(2.5, Math.PI), false).visible).toBe(false);
  });
});
