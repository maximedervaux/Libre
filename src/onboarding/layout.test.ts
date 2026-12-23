import { type Face, faceTransform } from '../book3d/faceTransform';
import { DYSLEXIC, USUAL } from '../shared/typeface';
import { dyslexicWidth } from '../test/openDyslexic';
import { BOOK, bookBox, COVER_RATIO, type Scene, sheetLayout, stripHeight, timerLayout } from './layout';
import { arrive, dressUp } from './poses';
import { DURATIONS } from './timing';

/** What the book covers during a whole demo, drawn `drawn` points tall, against its height. */
function reach(scene: Scene, drawn: number) {
  const width = drawn * 0.66;
  const thickness = drawn * 0.15;
  const all = { left: 0, right: 0, top: 0, bottom: 0 };
  const [poseOf, end] = scene === 'arrive' ? [arrive, DURATIONS[0]] : [dressUp, DURATIONS[3]];
  for (let t = 0; t <= end + 20; t += 20) {
    const { turn, open, x, y, scale, ribbon } = poseOf(t);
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

/** Width of the screen, and the height its scenes may get. */
const SCREENS = [
  ['320 × 568, police à 200 %', 320, 85],
  ['320 × 568', 320, 236],
  ['320 × 568, scène haute', 320, 317],
  ['iPhone, police à 200 %', 390, 127],
  ['iPhone', 390, 411],
  ['iPhone, scène haute', 390, 497],
  ['tablette', 834, 800],
] as const;

test.each(SCREENS)('%s : le livre tient dans sa scène, du début à la fin', (_, width, stage) => {
  for (const scene of ['arrive', 'unlock'] as const) {
    const { center, height } = bookBox(scene, stage, width);
    const { left, right, top, bottom } = reach(scene, height);
    expect(center + top * height).toBeGreaterThanOrEqual(0);
    expect(center + bottom * height).toBeLessThanOrEqual(stage - stripHeight(scene, stage));
    // Never over the page beside it.
    expect(width / 2 + left * height).toBeGreaterThanOrEqual(8);
    expect(width / 2 + right * height).toBeLessThanOrEqual(width - 8);
    expect(height).toBeGreaterThan(40);
  }
});

/** « Candide » and « Voltaire » in Noto Serif, the widest of the usual fonts, against their size. */
const WORDS = [[BOOK.title, 4.07], [BOOK.author, 4.4]] as const;

test.each(SCREENS)('%s : la fiche du livre tient, titre et auteur entiers', (_, width, stage) => {
  const sheet = sheetLayout(stage, width);
  expect(sheet.height).toBeLessThanOrEqual(stage * 0.9);
  expect(sheet.width).toBeLessThanOrEqual(width - 48);
  const cover = (sheet.height - 2 * sheet.padding) * COVER_RATIO;
  const room = sheet.width - 3 * sheet.padding - cover;
  const [title, author] = WORDS;
  expect(title[1] * sheet.title).toBeLessThanOrEqual(room);
  expect(author[1] * sheet.author).toBeLessThanOrEqual(room);
  expect(dyslexicWidth(title[0], sheet.title * DYSLEXIC.size)).toBeLessThanOrEqual(room);
  expect(dyslexicWidth(author[0], sheet.author * DYSLEXIC.size)).toBeLessThanOrEqual(room);
});

describe.each([['police habituelle', USUAL], ['police dyslexie', DYSLEXIC]] as const)('%s', (_name, typeface) => {
  test.each(SCREENS)('%s : le minuteur et ses barres tiennent, le minuteur domine', (_, width, stage) => {
    const { size, line, gap, chart } = timerLayout(stage, width, typeface);
    expect(line + gap + chart).toBeLessThanOrEqual(stage);
    // Each reel is as wide as its widest digit, the 8.
    const text = typeface.dyslexic ? dyslexicWidth('88:88', size * typeface.size) : 5 * 0.602 * size;
    expect(text).toBeLessThanOrEqual(width - 32);
    expect(line).toBeGreaterThan(chart);
    expect(chart).toBeGreaterThan(20);
  });
});
