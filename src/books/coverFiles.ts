import { Directory, File, Paths } from 'expo-file-system';

/** Downloaded covers: `<id>-web.jpg`, and `<id>.jpg` from earlier versions. */
export function coversDir(): Directory {
  return new Directory(Paths.document, 'covers');
}

/** Covers taken in photo: `<id>.<time>.jpg`. Never deleted with the downloads. */
export function photosDir(): Directory {
  return new Directory(Paths.document, 'photos');
}

const PHOTO = 'photos/';

/** What the database keeps for a photo: its folder says it is one. */
export function photoName(fileName: string): string {
  return `${PHOTO}${fileName}`;
}

export function isPhoto(cover: string | null): boolean {
  return cover?.startsWith(PHOTO) ?? false;
}

/** The database keeps a name, not a path: the absolute path changes with each iOS update. */
function coverFile(name: string): File {
  return isPhoto(name) ? new File(photosDir(), name.slice(PHOTO.length)) : new File(coversDir(), name);
}

export function coverUri(name: string): string {
  return coverFile(name).uri;
}

export function removeFile(file: File): void {
  try {
    if (file.exists) file.delete();
  } catch {
    // Nothing more to do: a leftover file is only wasted space.
  }
}

export function deleteCover(name: string | null): void {
  if (name !== null) removeFile(coverFile(name));
}
