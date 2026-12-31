import { DYSLEXIC, USUAL } from '../shared/typeface';
import { dyslexicWidth } from '../test/atkinson';
import { PAGES } from './pages';
import { COMPACT, fitText, NORMAL } from './textFit';

/** Widths of Georgia, in thousandths of its size. Noto Serif, on Android, is 11 % wider. */
const GEORGIA: Record<string, number> = {
  ' ': 241, ',': 270, '-': 374, '.': 270, ':': 313, C: 642, D: 750, E: 653, F: 599, P: 610, S: 561,
  a: 504, b: 560, c: 454, d: 574, e: 483, g: 509, h: 582, i: 293, l: 286, m: 881, n: 591, o: 539, p: 571, q: 560, r: 410,
  s: 432, t: 345, u: 575, v: 497, x: 505, z: 444, é: 483, '’': 227,
};
const widthOf = (text: string, size: number) =>
  ([...text].reduce((sum, letter) => sum + (GEORGIA[letter] ?? 1000), 0) / 1000) * 1.11 * size;

/** Word by word, as a phone does. */
function wrap(text: string, size: number, width: number, measure = widthOf): number {
  let lines = 1;
  let current = '';
  for (const word of text.split(' ')) {
    const next = current === '' ? word : `${current} ${word}`;
    if (measure(next, size) <= width) current = next;
    else {
      lines += 1;
      current = word;
    }
  }
  return lines;
}

const BUTTONS = ['Scanner mon premier livre', 'J’ai déjà une liste ailleurs', 'Plus tard'];
const last = PAGES[4]!;

test.each([
  ['360 × 640, trois boutons', 360, 640, 24, 48],
  ['320 × 568, iPhone', 320, 568, 20, 0],
  ['375 × 667, iPhone SE', 375, 667, 20, 0],
  ['390 × 844', 390, 844, 47, 34],
])('%s : tout le texte de la page 5 se voit à la police normale', (_, width, screen, above, below) => {
  const height = screen - above - 8 - below - 44;
  const minStage = screen * 0.15;
  const { title, sizes } = fitText(last, { width, height, minStage, fontScale: 1, typeface: USUAL, buttons: BUTTONS });
  const inner = width - 48;
  // The title also shrinks until « chez vous. » fits in the width.
  const titleSize = Math.min(title, inner / widthOf('chez vous.', 1));
  const text = 8 + 2 * titleSize * 1.36
    + sizes.gap + wrap(last.line, sizes.line.fontSize, inner) * sizes.line.lineHeight
    + sizes.gap + wrap(last.aside!, sizes.aside.fontSize, inner) * sizes.aside.lineHeight;
  // Around the label: padding, border, and the icon with its gap.
  const scan = Math.max(44, wrap(BUTTONS[0]!, 17, inner - 60) * 25 + 2);
  const other = Math.max(44, wrap(BUTTONS[1]!, 17, inner - 60) * 25 + 2);
  expect(text + 16 + scan + 8 + other + 8 + 44 + minStage).toBeLessThanOrEqual(height);
  expect(title).toBeGreaterThanOrEqual(30);
});

test('320 × 568, trois boutons : le texte de la page 5 défile, titre, ligne et boutons se voient', () => {
  const inner = 320 - 48;
  const height = 568 - 24 - 8 - 48 - 44;
  const minStage = 568 * 0.15;
  const { title, sizes } = fitText(last, { width: 320, height, minStage, fontScale: 1, typeface: USUAL, buttons: BUTTONS });
  const buttons = 16 + 44 + 8 + 44 + 8 + 44;
  const read = 8 + 2 * title * 1.36
    + sizes.gap + wrap(last.line, sizes.line.fontSize, inner) * sizes.line.lineHeight;
  expect(read).toBeLessThanOrEqual(height - minStage - buttons);
});

test('quand la place ne manque pas, rien ne rétrécit', () => {
  for (const page of PAGES) {
    const fit = fitText(page, { width: 608, height: 1200, minStage: 127, fontScale: 1, typeface: USUAL, buttons: [] });
    // « Débloquez. » is the only word too long for the largest size.
    expect(fit).toEqual({ title: page.title.includes('Débloquez') ? 89 : 96, sizes: NORMAL });
  }
});

test.each([320, 360, 390, 412, 600, 800])('%i de large : aucun mot du titre n’est coupé', (width) => {
  for (const page of PAGES.filter(({ titleLines }) => titleLines === 2)) {
    for (const fontScale of [1, 1.3, 1.5, 2]) {
      const room = { width, height: 760, minStage: 127, fontScale, buttons: [] };
      const { title } = fitText(page, { ...room, typeface: USUAL });
      const dyslexic = fitText(page, { ...room, typeface: DYSLEXIC }).title * DYSLEXIC.size;
      const drawn = fontScale > 1.3 ? title * fontScale : title;
      for (const word of page.title.split(' ')) {
        expect(widthOf(word, drawn)).toBeLessThanOrEqual(Math.min(width, 560) - 48);
        expect(dyslexicWidth(word, fontScale > 1.3 ? dyslexic * fontScale : dyslexic))
          .toBeLessThanOrEqual(Math.min(width, 560) - 48);
      }
    }
  }
});

test('sur un écran court, la grande police garde un titre lisible ; au-delà de 130 %, le texte défile', () => {
  const room = { width: 320, height: 444, minStage: 85, typeface: USUAL, buttons: BUTTONS };
  expect(fitText(last, { ...room, fontScale: 1.3 })).toEqual({ title: 28, sizes: COMPACT });
  // Drawn twice as large by the phone: 95, where « chez » and « vous. » still fit.
  expect(fitText(last, { ...room, fontScale: 2 })).toEqual({ title: 47.5, sizes: NORMAL });
});

test('police adaptée : sur un écran courant, tout le texte de la page 5 se voit', () => {
  const inner = 390 - 48;
  const height = 844 - 47 - 8 - 34 - 44;
  const minStage = 844 * 0.15;
  const { title, sizes } = fitText(last, {
    width: 390, height, minStage, fontScale: 1, typeface: DYSLEXIC, buttons: BUTTONS,
  });
  const measure = (text: string, size: number) => dyslexicWidth(text, size * DYSLEXIC.size);
  const block = (text: string, size: number) =>
    wrap(text, size, inner, measure) * size * DYSLEXIC.size * DYSLEXIC.leading + sizes.gap;
  const text = 8 + 2 * title * DYSLEXIC.size * DYSLEXIC.leading
    + block(last.line, sizes.line.fontSize) + block(last.aside!, sizes.aside.fontSize);
  const scan = wrap(BUTTONS[0]!, 17, inner - 60, measure) * 17 * DYSLEXIC.size * DYSLEXIC.leading + 2;
  const other = wrap(BUTTONS[1]!, 17, inner - 60, measure) * 17 * DYSLEXIC.size * DYSLEXIC.leading + 2;
  expect(text + 16 + Math.max(44, scan) + 8 + Math.max(44, other) + 8 + 44 + minStage).toBeLessThanOrEqual(height);
  expect(title).toBeGreaterThanOrEqual(28);
});
