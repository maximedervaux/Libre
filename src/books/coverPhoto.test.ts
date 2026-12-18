import { cropRect, frameRect } from './coverPhoto';

describe('cadre 2:3 centré', () => {
  test('aperçu haut : la largeur décide', () => {
    expect(frameRect({ width: 360, height: 600 }, 24)).toEqual({ x: 24, y: 66, width: 312, height: 468 });
  });

  test('aperçu large : la hauteur décide', () => {
    expect(frameRect({ width: 600, height: 400 }, 20)).toEqual({ x: 180, y: 20, width: 240, height: 360 });
  });
});

describe('recadrage en pixels de la photo, l’aperçu la remplissant (cover)', () => {
  test('mêmes proportions : simple changement d’échelle', () => {
    const frame = { x: 50, y: 50, width: 200, height: 300 };
    expect(cropRect({ width: 3000, height: 4000 }, { width: 300, height: 400 }, frame)).toEqual({
      originX: 500, originY: 500, width: 2000, height: 3000,
    });
  });

  test('photo portrait dans un aperçu plus haut : les bords gauche et droit sont coupés', () => {
    // scale 0.375, shown 450 × 600, 75 cut on each side
    const frame = { x: 30, y: 105, width: 240, height: 360 };
    expect(cropRect({ width: 1200, height: 1600 }, { width: 300, height: 600 }, frame)).toEqual({
      originX: 280, originY: 280, width: 640, height: 960,
    });
  });

  test('photo paysage (téléphone tourné, taille après rotation) dans un aperçu portrait', () => {
    // scale 1/3, shown 533 × 400, 116.67 cut on each side
    const frame = { x: 50, y: 50, width: 200, height: 300 };
    expect(cropRect({ width: 1600, height: 1200 }, { width: 300, height: 400 }, frame)).toEqual({
      originX: 500, originY: 150, width: 600, height: 900,
    });
  });

  test('aperçu plus large que la photo : le haut et le bas sont coupés', () => {
    // scale 0.5, shown 600 × 800, 200 cut at the top and the bottom
    const frame = { x: 200, y: 50, width: 200, height: 300 };
    expect(cropRect({ width: 1200, height: 1600 }, { width: 600, height: 400 }, frame)).toEqual({
      originX: 400, originY: 500, width: 400, height: 600,
    });
  });

  test('valeurs entières, toujours dans la photo', () => {
    const photo = { width: 1001, height: 1333 };
    const view = { width: 411, height: 557 };
    const rect = cropRect(photo, view, { x: -3, y: 0.4, width: 420, height: 600 });
    for (const value of Object.values(rect)) expect(Number.isInteger(value)).toBe(true);
    expect(rect.originX).toBeGreaterThanOrEqual(0);
    expect(rect.originY).toBeGreaterThanOrEqual(0);
    expect(rect.originX + rect.width).toBeLessThanOrEqual(photo.width);
    expect(rect.originY + rect.height).toBeLessThanOrEqual(photo.height);
  });
});
