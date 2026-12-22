import { REST } from '../book3d/faceTransform';
import { DEFAULT_FINISH } from '../book3d/finish';
import {
  blend, type BookPose, DURATIONS, FINISHES, HIDDEN, pausedAt, poseAt, wornBy,
} from './poses';
import { timerText } from './timing';

const PAGES = [0, 1, 2, 3, 4];
const TURN = 2 * Math.PI;
const end = (page: number) => poseAt(page, DURATIONS[page]!);
const finishAt = (page: number, t: number) => FINISHES[wornBy(poseAt(page, t))];
const same = (a: number, b: number) => Math.abs(Math.sin((a - b) / 2)) < 1e-6;

test.each(PAGES)('page %i : la démo avance sans saut et s’arrête', (page) => {
  let last = poseAt(page, 0);
  for (let t = 16; t <= DURATIONS[page]!; t += 16) {
    const pose = poseAt(page, t);
    expect(Math.abs(pose.turn - last.turn)).toBeLessThan(0.3);
    expect(Math.abs(pose.open - last.open)).toBeLessThan(0.15);
    for (const key of ['x', 'y', 'scale', 'ribbon'] as const) {
      expect(Math.abs(pose[key] - last[key])).toBeLessThan(0.1);
    }
    last = pose;
  }
  expect(poseAt(page, DURATIONS[page]! + 5000)).toEqual(end(page));
});

test('1 : le livre arrive en tournant, fermé, puis s’ouvre', () => {
  expect(poseAt(0, 0)).toMatchObject({ opacity: 0, open: 0 });
  expect(poseAt(0, 0).turn).toBeCloseTo(REST - TURN);
  expect(poseAt(0, 1200).open).toBe(0);
  expect(end(0).open).toBeGreaterThan(Math.PI / 2);
  expect(end(0)).toMatchObject({ opacity: 1, scale: 1 });
});

test('2 : le livre attend la fin du scan pour surgir', () => {
  expect(poseAt(1, 1000).opacity).toBe(0);
  expect(end(1)).toMatchObject({ opacity: 1, scale: 1, open: 0 });
});

test('3 : un tour complet, puis le repos ; le minuteur va de 00:00 à 25:00', () => {
  expect(end(2).turn - poseAt(2, 0).turn).toBeCloseTo(TURN);
  expect(same(end(2).turn, REST)).toBe(true);
  expect(timerText(0)).toBe('00:00');
  expect(timerText(DURATIONS[2])).toBe('25:00');
  expect(timerText(99_999)).toBe('25:00');
  const texts = Array.from({ length: 300 }, (_, i) => timerText(i * 20));
  expect([...texts].sort()).toEqual(texts);
  expect(texts.every((text) => /^\d\d:\d\d$/.test(text))).toBe(true);
});

test('4 : nu, puis un ruban rouge, puis la tranche dorée', () => {
  expect(finishAt(3, 0)).toEqual(DEFAULT_FINISH);
  expect(finishAt(3, 2000)).toEqual({ ribbon: 'red', edge: 'paper' });
  expect(finishAt(3, DURATIONS[3])).toEqual({ ribbon: 'red', edge: 'gilded' });
});

test('4 : la tranche change pendant que le livre la cache, puis elle se montre', () => {
  const steps = Array.from({ length: DURATIONS[3] }, (_, t) => poseAt(3, t));
  const change = steps.findIndex(({ gild }) => gild >= 0.5);
  // The pages face the reader when the sine is negative. React draws the change a little later.
  for (const late of [0, 100, 200]) expect(Math.sin(steps[change + late]!.turn)).toBeGreaterThan(0);
  expect(Math.sin(end(3).turn)).toBeLessThan(-0.5);
});

test('5 : le livre s’ouvre, se referme et se pose, avec ses finitions', () => {
  expect(Math.max(...Array.from({ length: 200 }, (_, i) => poseAt(4, i * 10).open))).toBeGreaterThan(2);
  expect(poseAt(4, 1000).y).toBeLessThan(0);
  expect(end(4)).toMatchObject({ open: 0, x: 0, y: 0, scale: 1, opacity: 1 });
  expect(finishAt(4, 0)).toEqual({ ribbon: 'red', edge: 'gilded' });
});

test('les trois premières pages montrent le livre sans finition', () => {
  for (const page of [0, 1, 2]) {
    for (let t = 0; t <= DURATIONS[page]!; t += 50) expect(finishAt(page, t)).toEqual(DEFAULT_FINISH);
  }
});

describe('d’une page à l’autre', () => {
  // Left in the middle of its demo, whichever page comes next.
  const left = PAGES.flatMap((page) => [0.1, 0.4, 0.7, 1].map((part) => poseAt(page, DURATIONS[page]! * part)));

  test('la page suivante part de la pose affichée, et finit sur la sienne', () => {
    for (const from of [HIDDEN, ...left]) {
      for (const page of PAGES) {
        const to = poseAt(page, 0);
        const start = blend(from, to, 0);
        expect({ ...start, turn: 0 }).toEqual({ ...from, turn: 0 });
        expect(same(start.turn, from.turn)).toBe(true);
        expect(blend(from, to, 1)).toEqual(to);
      }
    }
  });

  test('le livre prend le plus court chemin', () => {
    const at = (turn: number): BookPose => ({ ...HIDDEN, turn });
    expect(Math.abs(blend(at(REST + 3 * TURN), at(REST), 0).turn - REST)).toBeLessThan(1e-6);
    expect(Math.abs(blend(at(REST - TURN + 0.1), at(REST), 0).turn - REST)).toBeLessThan(0.11);
  });

  test('une page quittée garde l’instant où elle s’est arrêtée, les autres le leur', () => {
    expect(pausedAt([0, 0, 0, 0, 0], 1, 640)).toEqual([0, 640, 0, 0, 0]);
    expect(pausedAt([9, 640, 0, 0, 0], 2, 12)).toEqual([9, 640, 12, 0, 0]);
    // Before the first page there is none to pause.
    expect(pausedAt([0, 0, 0, 0, 0], -1, 0)).toEqual([0, 0, 0, 0, 0]);
  });
});
