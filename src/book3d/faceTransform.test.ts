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
