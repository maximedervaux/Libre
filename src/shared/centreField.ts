type Span = { top: number; bottom: number };

/**
 * Where to scroll so that a field sits in the middle of what the keyboard leaves in view. Null for
 * a field taller than that, a long note: what matters is its cursor, not its middle.
 */
export function centreField(field: Span, view: Span, offset: number): number | null {
  if (field.bottom - field.top > view.bottom - view.top) return null;
  const shift = (field.top + field.bottom) / 2 - (view.top + view.bottom) / 2;
  return Math.max(0, offset + shift);
}
