import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { removeFile } from './coverFiles';
import { cropRect, type Rect, type Size } from './coverPhoto';

/** Wide enough for the largest book on screen, small enough to stay light. */
const WIDTH = 800;
const QUALITY = 0.8;
const DRAFT = /^draft\.\d+\.jpg$/;

/** A photo not yet used: in the cache, which the phone may empty. */
function draftsDir(): Directory {
  return new Directory(Paths.cache, 'photos');
}

/** Only names this app gives: the name may come from a link. */
export function isDraftName(value: unknown): value is string {
  return typeof value === 'string' && DRAFT.test(value);
}

export function draftFile(name: string): File {
  return new File(draftsDir(), name);
}

export function discardDraft(name: string | null): void {
  if (name !== null) removeFile(draftFile(name));
}

/**
 * Crops the camera's picture to the frame drawn over the preview, at most 800 px wide, into a
 * draft whose name it returns. The picture itself is deleted. Nothing leaves the phone.
 */
export async function makeDraft(picture: string, view: Size, frame: Rect, now: Date): Promise<string> {
  // The image as the manipulator sees it, already turned upright: its size is the one to crop.
  const full = await ImageManipulator.manipulate(picture).renderAsync();
  try {
    const crop = cropRect(full, view, frame);
    const context = ImageManipulator.manipulate(full).crop(crop);
    if (crop.width > WIDTH) context.resize({ width: WIDTH });
    const image = await context.renderAsync();
    const saved = await image.saveAsync({ compress: QUALITY, format: SaveFormat.JPEG });
    image.release();
    const name = `draft.${now.getTime()}.jpg`;
    draftsDir().create({ intermediates: true, idempotent: true });
    await new File(saved.uri).move(draftFile(name));
    return name;
  } finally {
    full.release();
    removeFile(new File(picture));
  }
}
