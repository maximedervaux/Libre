import { DYSLEXIC } from '../shared/typeface';

/** Widths of Atkinson Hyperlegible Next Regular 2.001, in thousandths of its size, read from the font file. */
const WIDTHS: Record<string, number> = {
  ' ': 280, ',': 210, '-': 362, '.': 210, ':': 210, '’': 236, A: 626, B: 613, C: 645, D: 669, E: 569, F: 552, G: 694, H: 694,
  I: 392, J: 512, K: 631, L: 541, M: 824, N: 693, O: 714, P: 592, Q: 724, R: 614, S: 592, T: 558, U: 690, V: 593,
  W: 856, X: 623, Y: 575, Z: 607, À: 626, É: 569, a: 525, b: 566, c: 485, d: 564, e: 538, f: 314, g: 558, h: 550,
  i: 252, j: 245, k: 492, l: 262, m: 845, n: 550, o: 548, p: 566, q: 574, r: 349, s: 471, t: 326, u: 540, v: 461,
  w: 684, x: 481, y: 449, z: 460, à: 525, é: 538, è: 538, ê: 538, ç: 485,
};
/** All the digits, once tabular. */
const DIGIT = 632;

/** Of a text drawn at `size`, once the typeface has changed it, with the space between its letters. */
export function dyslexicWidth(text: string, size: number): number {
  const letters = [...text].map((letter) => WIDTHS[letter] ?? (/\d/.test(letter) ? DIGIT : 1200));
  return letters.reduce((sum, width) => sum + (width / 1000 + DYSLEXIC.spacing) * size, 0);
}
