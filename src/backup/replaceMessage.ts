/** What replacing the current books by those of the file will do. */
export function replaceMessage(current: number, incoming: number): string {
  if (incoming === 0) {
    if (current === 0) return 'Le fichier ne contient aucun livre, et vous n’en avez aucun.';
    return `Le fichier ne contient aucun livre. ${
      current === 1
        ? 'Votre livre actuel sera supprimé.'
        : `Vos ${current} livres actuels seront supprimés.`
    }`;
  }
  if (current === 0) {
    return `Vous n’avez aucun livre. ${
      incoming === 1
        ? 'Le livre du fichier sera ajouté.'
        : `Les ${incoming} livres du fichier seront ajoutés.`
    }`;
  }
  const replaced =
    current === 1 ? 'Votre livre actuel sera remplacé' : `Vos ${current} livres actuels seront remplacés`;
  return `${replaced} par ${incoming === 1 ? 'le livre' : `les ${incoming} livres`} du fichier.`;
}
