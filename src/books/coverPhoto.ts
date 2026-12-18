export type Size = { width: number; height: number };
export type Rect = Size & { x: number; y: number };
export type Crop = { originX: number; originY: number; width: number; height: number };

/** A book's proportions. */
const RATIO = 2 / 3;

/** The largest 2:3 frame centred in the view, `margin` away from its edges. */
export function frameRect(view: Size, margin: number): Rect {
  const width = Math.min(view.width - 2 * margin, (view.height - 2 * margin) * RATIO);
  const height = width / RATIO;
  return { x: (view.width - width) / 2, y: (view.height - height) / 2, width, height };
}

/**
 * The frame drawn over the preview, in pixels of the photo. The preview fills its view like
 * `cover`: scaled until both sides fill it, centred, the overflow cut. `photo` is the size of the
 * image as displayed, after its EXIF rotation. Whole pixels, always inside the photo.
 */
export function cropRect(photo: Size, view: Size, frame: Rect): Crop {
  const scale = Math.max(view.width / photo.width, view.height / photo.height);
  const offsetX = (photo.width * scale - view.width) / 2;
  const offsetY = (photo.height * scale - view.height) / 2;
  const originX = clamp(Math.round((frame.x + offsetX) / scale), photo.width - 1);
  const originY = clamp(Math.round((frame.y + offsetY) / scale), photo.height - 1);
  return {
    originX,
    originY,
    width: Math.max(1, Math.min(Math.round(frame.width / scale), photo.width - originX)),
    height: Math.max(1, Math.min(Math.round(frame.height / scale), photo.height - originY)),
  };
}

function clamp(value: number, max: number): number {
  return Math.min(Math.max(value, 0), max);
}
