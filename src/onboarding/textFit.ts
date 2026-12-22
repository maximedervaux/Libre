import type { Page } from './pages';

/** Beyond this font size, the text scrolls and its buttons with it. */
export const LARGE_TEXT = 1.3;
export const BUTTONS_GAP = 8;
export const BUTTONS_TOP = 16;
/** On each side of the text. */
export const TEXT_MARGIN = 24;
/** The text stops there on a tablet, its margins included. */
export const WIDEST = 560;

const LARGEST = 96;
/** Under this size, the smaller texts shrink too, to leave the title some room. */
const SMALL = 44;
const SMALLEST = 28;
/** Height of a line of title, against its size: Android's serif is the tallest. */
const LEADING = 1.36;
/** Average width of a letter, against its size, with what is lost at the end of each line. */
const LETTER = 0.57;

export const NORMAL = {
  line: { fontSize: 19, lineHeight: 27 },
  aside: { fontSize: 15, lineHeight: 22 },
  gap: 8,
} as const;
export const COMPACT = {
  line: { fontSize: 17, lineHeight: 24 },
  aside: { fontSize: 14, lineHeight: 20 },
  gap: 4,
} as const;
type Sizes = typeof NORMAL | typeof COMPACT;

/** At most as many lines as the text takes in `width`. */
function linesOf(text: string, fontSize: number, width: number): number {
  return Math.ceil((text.length * fontSize * LETTER) / width);
}

function textHeight({ line, aside }: Page, sizes: Sizes, width: number, scale: number): number {
  const block = (text: string, { fontSize, lineHeight }: Sizes['line' | 'aside']) =>
    linesOf(text, fontSize * scale, width) * lineHeight * scale + sizes.gap;
  return NORMAL.gap + block(line, sizes.line) + (aside ? block(aside, sizes.aside) : 0);
}

/** The buttons under the text: `Button` draws its label at 17 / 25, beside an icon. */
function buttonsHeight(labels: readonly string[], width: number, scale: number): number {
  return labels.reduce((sum, label, index) => {
    const lines = linesOf(label, 17 * scale, width - (index === 0 ? 60 : 34));
    return sum + Math.max(44, lines * 25 * scale + 2) + (index === 0 ? BUTTONS_TOP : BUTTONS_GAP);
  }, 0);
}

/** On two lines, Android would rather cut a word than shrink it: the longest must fit on its own. */
function widestTitle({ title, titleLines }: Page, width: number): number {
  if (titleLines === 1) return LARGEST;
  const longest = Math.max(...title.split(' ').map((word) => word.length));
  return Math.min(LARGEST, Math.floor(width / (longest * LETTER)));
}

type Room = { width: number; height: number; minStage: number; fontScale: number; buttons: readonly string[] };
export type TextFit = { title: number; sizes: Sizes };

/**
 * The largest title that leaves everything in view, at the system font size asked for. It only
 * matters on short screens; elsewhere the width of the title decides (`adjustsFontSizeToFit`).
 */
export function fitText(page: Page, { width, height, minStage, fontScale, buttons }: Room): TextFit {
  const inner = Math.min(width, WIDEST) - 2 * TEXT_MARGIN;
  const widest = widestTitle(page, inner);
  if (fontScale > LARGE_TEXT) return { title: Math.min(LARGEST, widest / fontScale), sizes: NORMAL };
  const left = height - minStage - buttonsHeight(buttons, inner, fontScale);
  const titleWith = (sizes: Sizes) =>
    Math.floor((left - textHeight(page, sizes, inner, fontScale)) / (page.titleLines * LEADING));
  const usual = titleWith(NORMAL);
  if (usual >= SMALL) return { title: Math.min(widest, usual), sizes: NORMAL };
  return { title: Math.min(widest, Math.max(SMALLEST, titleWith(COMPACT))), sizes: COMPACT };
}
