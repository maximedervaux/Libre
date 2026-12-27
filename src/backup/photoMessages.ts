/** Photos left out of the exported file; null when there is nothing to say. */
export function leftOut(count: number): string | null {
  if (count <= 0) return null;
  return count === 1 ? '1 photo n’est pas dans la sauvegarde.' : `${count} photos ne sont pas dans la sauvegarde.`;
}

/** Photos of an imported file that could not be written; null when there is nothing to say. */
export function notRestored(count: number): string | null {
  if (count <= 0) return null;
  return count === 1 ? '1 photo n’a pas pu être reprise.' : `${count} photos n’ont pas pu être reprises.`;
}
