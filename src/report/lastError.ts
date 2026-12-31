import { File, Paths } from 'expo-file-system';
import { APP } from '../shared/appVersion';
import { errorText } from './report';

/** A file, not a setting: the error may come from the database. It never leaves the phone alone. */
const lastErrorFile = () => new File(Paths.document, 'last-error.txt');

/** Synchronous: the app may be about to close. Only the last error is kept. */
export function saveError(error: unknown, now: Date): void {
  try {
    const when = `${now.toISOString()}, Libre ${APP.version ?? '?'}`;
    lastErrorFile().writeSync(`${when}\n${errorText(error)}`);
  } catch {
    // A full disk must not hide the first error.
  }
}

export function readLastError(): string | null {
  try {
    const file = lastErrorFile();
    return file.exists ? file.textSync() : null;
  } catch {
    return null;
  }
}

/** Keeps what makes the app crash, then lets it crash as before. To call once, at launch. */
export function recordCrashes(): void {
  const previous = ErrorUtils.getGlobalHandler();
  ErrorUtils.setGlobalHandler((error: unknown, isFatal) => {
    saveError(error, new Date());
    previous(error, isFatal);
  });
}
