/** Widths of OpenDyslexic Regular 0.990, in thousandths of its size, read from the font file. */
const WIDTHS: Record<string, number> = {
  ' ': 847, ',': 321, '-': 601, '.': 261, ':': 271, '’': 330, C: 1003, D: 1089, E: 925, F: 857, L: 909, P: 920, S: 1125,
  A: 1136, T: 1077, V: 1158, a: 820, b: 859, c: 747, d: 843, e: 830, é: 830, f: 630, g: 805, h: 822, i: 452, j: 646, k: 816, l: 540,
  m: 1170, n: 815, o: 828, p: 819, q: 947, r: 659, s: 773, t: 712, u: 800, v: 900, w: 1040, x: 891, y: 838, z: 817,
  0: 664, 1: 580, 2: 639, 3: 640, 4: 665, 5: 632, 6: 664, 7: 628, 8: 682, 9: 663,
};

/** Of a text drawn at `size`, once the typeface has changed it. */
export function dyslexicWidth(text: string, size: number): number {
  return ([...text].reduce((sum, letter) => sum + (WIDTHS[letter] ?? 1200), 0) / 1000) * size;
}
