/** Space between two cards. */
export const CARD_GAP = 12;
/** Share of the screen a card takes when there are several: the next one shows at the edge. */
const CARD_SHARE = 0.85;

export type CarouselLayout = {
  cardWidth: number;
  /** From one card to the next. */
  interval: number;
  /** Where the carousel stops for each card; the last one stops at the end. */
  offsets: number[];
};

/** `viewport` is the full width of the carousel, `padding` the margin before the first card. */
export function carouselLayout(viewport: number, padding: number, count: number): CarouselLayout {
  const inner = viewport - 2 * padding;
  const cardWidth = count > 1 ? Math.round(inner * CARD_SHARE) : inner;
  const interval = cardWidth + CARD_GAP;
  const end = Math.max(0, 2 * padding + count * cardWidth + (count - 1) * CARD_GAP - viewport);
  const offsets = Array.from({ length: count }, (_, index) => Math.min(index * interval, end));
  return { cardWidth, interval, offsets };
}

/** An import can bring dozens of books being read: their dots may not fit on one line. */
export function dotsFit(
  count: number, room: number, { dot, active, gap }: { dot: number; active: number; gap: number },
): boolean {
  return (count - 1) * (dot + gap) + active <= room;
}
