import type { ImportedBook } from './library';
import type { ImportFile } from './readFile';

const books = (count: number) => (count > 1 ? `${count} livres` : `${count} livre`);

export type Summary = {
  title: string;
  /** One fact each. */
  lines: string[];
  /** Null when there is nothing to add. */
  action: string | null;
};

/** What the import will do, before it writes anything. `missing`: the books to add. */
export function summarize(file: ImportFile, missing: ImportedBook[]): Summary {
  const count = (status: ImportedBook['status']) => missing.filter((book) => book.status === status).length;
  const finished = count('finished');
  const abandoned = count('abandoned');
  const undated = missing.filter((book) => book.status === 'finished' && book.finishedAt === null).length;
  const present = file.books.length - missing.length;
  const lines: string[] = [];
  if (missing.length > 0) {
    const parts = [
      `${finished} ${finished > 1 ? 'terminés' : 'terminé'}`, `${count('reading')} en cours`, `${count('toRead')} à lire`,
    ];
    if (abandoned > 0) parts.push(`${abandoned} ${abandoned > 1 ? 'abandonnés' : 'abandonné'}`);
    lines.push(`À ajouter : ${parts.join(', ')}.`);
  }
  if (undated > 0) {
    lines.push(
      undated > 1
        ? `${undated} livres terminés n’ont pas de date de fin. Ils comptent dans le total, pas dans l’année.`
        : '1 livre terminé n’a pas de date de fin. Il compte dans le total, pas dans l’année.',
    );
  }
  if (present > 0) {
    lines.push(
      present > 1
        ? `${present} livres sont déjà dans Libre. Ils ne changeront pas.`
        : '1 livre est déjà dans Libre. Il ne changera pas.',
    );
  }
  if (file.unreadable > 0) {
    lines.push(
      file.unreadable > 1
        ? `${file.unreadable} lignes illisibles sont laissées de côté.`
        : '1 ligne illisible est laissée de côté.',
    );
  }
  return {
    title: file.books.length > 1 ? `${books(file.books.length)} trouvés` : '1 livre trouvé',
    lines,
    action: missing.length === 0 ? null : `Ajouter ${books(missing.length)}`,
  };
}

/** Once written. */
export function doneMessage(added: number): string {
  return added > 1 ? `${added} livres ajoutés.` : `${added} livre ajouté.`;
}
