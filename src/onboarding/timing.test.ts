import { barAt, DURATIONS, scanAt, spineAt, timerText } from './timing';

const BARS = [0, 1, 2, 3, 4, 5, 6];
const SPINES = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const LEANING = 8;
const [, SCAN_END, READ_END, , SHELF_END] = DURATIONS;
const every = (end: number, step = 16) => Array.from({ length: Math.ceil(end / step) + 1 }, (_, i) => i * step);

test('chaque démo est brève', () => {
  for (const duration of DURATIONS) expect(duration).toBeLessThanOrEqual(2800);
});

describe('2 : le scan', () => {
  test('le trait passe une fois, de haut en bas ; la fiche attend qu’il ait fini', () => {
    const steps = every(SCAN_END).map(scanAt);
    const lit = steps.filter(({ beam }) => beam > 0 && beam < 1).map(({ beam }) => beam);
    expect(lit.length).toBeGreaterThan(20);
    expect([...lit].sort((a, b) => a - b)).toEqual(lit);
    for (const { beam, sheet } of steps) if (beam < 1) expect(sheet).toBe(0);
  });

  test('à la fin, il ne reste que la fiche', () => {
    expect(scanAt(0)).toMatchObject({ code: 1, frame: 0, sheet: 0, text: 0 });
    expect(scanAt(SCAN_END)).toEqual({ beam: 1, code: 0, frame: 1, sheet: 1, text: 1 });
    expect(scanAt(SCAN_END + 5000)).toEqual(scanAt(SCAN_END));
  });
});

describe('3 : la lecture', () => {
  test('le minuteur va de 00:00 à 25:00, sans revenir en arrière', () => {
    expect(timerText(0)).toBe('00:00');
    expect(timerText(READ_END)).toBe('25:00');
    expect(timerText(99_999)).toBe('25:00');
    const texts = every(READ_END).map(timerText);
    expect([...texts].sort()).toEqual(texts);
    expect(texts.every((text) => /^\d\d:\d\d$/.test(text))).toBe(true);
  });

  test('les barres montent l’une après l’autre, et sont toutes hautes à la fin', () => {
    for (const bar of BARS) {
      expect(barAt(bar, 0)).toBe(0);
      expect(barAt(bar, READ_END)).toBe(1);
    }
    for (const t of every(READ_END)) {
      for (const bar of BARS.slice(1)) expect(barAt(bar, t)).toBeLessThanOrEqual(barAt(bar - 1, t));
    }
  });
});

describe('5 : l’étagère', () => {
  test('vide d’abord, puis les livres viennent un à un', () => {
    for (const i of SPINES) expect(spineAt(i, 0).opacity).toBe(0);
    const arrivals = SPINES.map((i) => every(SHELF_END, 1).findIndex((t) => spineAt(i, t).opacity > 0));
    arrivals.slice(1).forEach((at, i) => expect(at - arrivals[i]!).toBeGreaterThanOrEqual(100));
  });

  test('rien ne saute, et tout finit calme : droit et posé, sauf le dernier, qui s’appuie', () => {
    for (const i of SPINES) {
      let last = spineAt(i, 0);
      for (const t of every(SHELF_END)) {
        const now = spineAt(i, t);
        expect(Math.abs(now.lift - last.lift)).toBeLessThan(0.15);
        expect(Math.abs(now.lean - last.lean)).toBeLessThan(0.15);
        last = now;
      }
      expect(spineAt(i, SHELF_END)).toEqual({ opacity: 1, lift: 0, lean: i === LEANING ? 1 : 0 });
      expect(spineAt(i, SHELF_END + 5000)).toEqual(spineAt(i, SHELF_END));
    }
  });
});
