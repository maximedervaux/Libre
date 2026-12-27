import { isRecord } from '../shared/guards';
import { parseCsv } from './csv';
import { decodeText } from './decode';
import { gatherBooks, type ImportedBook } from './library';
import { SOURCES, type SourceId } from './sources';
import { words } from './values';

export type ImportFile = {
  source: SourceId;
  books: ImportedBook[];
  /** Lines without a title: there is nothing to add. */
  unreadable: number;
};
/** What to tell the reader instead, in two parts like an alert. */
export type FileProblem = { problem: string; advice: string };

const UNKNOWN: FileProblem = {
  problem: 'Ce fichier n’est pas reconnu.',
  advice: 'Choisissez le fichier CSV exporté de Babelio, de Goodreads ou de StoryGraph, tel que vous l’avez reçu.',
};
const ARCHIVE: FileProblem = {
  problem: 'Ce fichier est compressé, ou vient d’un tableur.',
  advice: 'Choisissez le fichier CSV d’origine. S’il est dans un .zip, ouvrez d’abord le .zip.',
};
const BACKUP: FileProblem = {
  problem: 'C’est une sauvegarde Libre.',
  advice: 'Pour la reprendre, allez dans les Réglages, « Importer une sauvegarde ».',
};
const EMPTY: FileProblem = {
  problem: 'Ce fichier ne contient aucun livre.',
  advice: 'Vérifiez que l’export est terminé, puis choisissez-le de nouveau.',
};

function isBackup(text: string): boolean {
  if (!text.trimStart().startsWith('{')) return false;
  try {
    const value: unknown = JSON.parse(text);
    return isRecord(value) && value.app === 'libre';
  } catch {
    return false;
  }
}

/** No text has a null byte; an image, a video or a PDF has one soon. */
const BINARY_PROBE = 8192;

/** Never throws: anything can be picked. Writes nothing. */
export function readImportFile(bytes: Uint8Array, now: Date): ImportFile | FileProblem {
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return ARCHIVE; // « PK »: .zip and .xlsx
  if (bytes.subarray(0, BINARY_PROBE).includes(0)) return UNKNOWN;
  const text = decodeText(bytes);
  if (isBackup(text)) return BACKUP;
  const [header = [], ...rows] = parseCsv(text);
  const columns = new Map<string, number>();
  header.map(words).forEach((name, index) => {
    if (!columns.has(name)) columns.set(name, index);
  });
  const source = SOURCES.find((known) => known.columns.every((name) => columns.has(name)));
  if (!source) return UNKNOWN;
  const entries = rows
    .map((row) => source.read((name) => row[columns.get(name) ?? -1] ?? '', now))
    .filter(({ title }) => title !== '');
  if (entries.length === 0) return EMPTY;
  return { source: source.id, books: gatherBooks(entries, now), unreadable: rows.length - entries.length };
}
