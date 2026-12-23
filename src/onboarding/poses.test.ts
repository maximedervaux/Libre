import { REST } from '../book3d/faceTransform';
import { DEFAULT_FINISH } from '../book3d/finish';
import { arrive, dressUp, FINISHES, wornBy } from './poses';
import { DURATIONS } from './timing';

const TURN = 2 * Math.PI;
const [FIRST, , , FOURTH] = DURATIONS;
const finishAt = (t: number) => FINISHES[wornBy(dressUp(t))];

test.each([
  ['page 1', arrive, FIRST],
  ['page 4', dressUp, FOURTH],
] as const)('%s : le livre bouge sans saut et s’arrête', (_, poseOf, end) => {
  let last = poseOf(0);
  for (let t = 16; t <= end; t += 16) {
    const pose = poseOf(t);
    expect(Math.abs(pose.turn - last.turn)).toBeLessThan(0.3);
    expect(Math.abs(pose.open - last.open)).toBeLessThan(0.15);
    for (const key of ['x', 'y', 'scale', 'ribbon'] as const) {
      expect(Math.abs(pose[key] - last[key])).toBeLessThan(0.1);
    }
    last = pose;
  }
  expect(poseOf(end + 5000)).toEqual(poseOf(end));
});

test('1 : le livre arrive en tournant, fermé, puis s’ouvre, sans finition', () => {
  expect(arrive(0)).toMatchObject({ opacity: 0, open: 0 });
  expect(arrive(0).turn).toBeCloseTo(REST - TURN);
  expect(arrive(1200).open).toBe(0);
  expect(arrive(FIRST).open).toBeGreaterThan(Math.PI / 2);
  expect(arrive(FIRST)).toMatchObject({ opacity: 1, scale: 1 });
  for (let t = 0; t <= FIRST; t += 50) expect(FINISHES[wornBy(arrive(t))]).toEqual(DEFAULT_FINISH);
});

test('4 : il arrive avec sa page, posé et fermé', () => {
  expect(dressUp(0)).toMatchObject({ opacity: 1, scale: 1, open: 0, x: 0, turn: REST });
  expect(dressUp(0).y).toBeCloseTo(0);
});

test('4 : nu, puis un ruban rouge, puis la tranche dorée', () => {
  expect(finishAt(0)).toEqual(DEFAULT_FINISH);
  expect(finishAt(1400)).toEqual({ ribbon: 'red', edge: 'paper' });
  expect(finishAt(FOURTH)).toEqual({ ribbon: 'red', edge: 'gilded' });
});

test('4 : la tranche change pendant que le livre la cache, puis elle se montre', () => {
  const steps = Array.from({ length: FOURTH }, (_, t) => dressUp(t));
  const change = steps.findIndex(({ gild }) => gild >= 0.5);
  // The pages face the reader when the sine is negative. React draws the change a little later.
  for (const late of [0, 100, 200]) expect(Math.sin(steps[change + late]!.turn)).toBeGreaterThan(0);
  expect(Math.sin(dressUp(FOURTH).turn)).toBeLessThan(-0.5);
});
