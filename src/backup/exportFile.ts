import { Directory, File, Paths } from 'expo-file-system';
import { isRecord } from '../shared/guards';

const DAY_MS = 86_400_000;

function deleteOld(exports: Directory, now: Date): void {
  try {
    for (const old of exports.list()) {
      if (now.getTime() - Number(old.name) > DAY_MS) old.delete();
    }
  } catch {
    // Nothing more to do: a leftover file is only wasted space.
  }
}

/** A folder for each export: an app may still be sending the previous one, of the same name. */
export async function writeToCache(text: string, name: string, now: Date): Promise<File> {
  const exports = new Directory(Paths.cache, 'exports');
  exports.create({ intermediates: true, idempotent: true });
  deleteOld(exports, now);
  const folder = new Directory(exports, String(now.getTime()));
  folder.create({ idempotent: true });
  const file = new File(folder, name);
  await file.write(text);
  return file;
}

/** Android only. False when the reader gives up choosing a folder. */
export async function saveToFolder(read: () => Promise<string>, name: string): Promise<boolean> {
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch (reason) {
    if (isRecord(reason) && reason.code === 'ERR_PICKER_CANCELLED') return false;
    throw reason;
  }
  const text = await read();
  const file = folder.createFile(name, 'application/json'); // renamed by Android if the name is taken
  if (file.size > 0) throw new Error('Ce fichier existe déjà.');
  try {
    await file.write(text);
  } catch (reason) {
    file.delete();
    throw reason;
  }
  return true;
}
