import { replaceMessage } from './replaceMessage';

test.each([
  [12, 340, 'Vos 12 livres actuels seront remplacés par les 340 livres du fichier.'],
  [1, 2, 'Votre livre actuel sera remplacé par les 2 livres du fichier.'],
  [2, 1, 'Vos 2 livres actuels seront remplacés par le livre du fichier.'],
  [0, 3, 'Vous n’avez aucun livre. Les 3 livres du fichier seront ajoutés.'],
  [0, 1, 'Vous n’avez aucun livre. Le livre du fichier sera ajouté.'],
  [3, 0, 'Le fichier ne contient aucun livre. Vos 3 livres actuels seront supprimés.'],
  [1, 0, 'Le fichier ne contient aucun livre. Votre livre actuel sera supprimé.'],
  [0, 0, 'Le fichier ne contient aucun livre, et vous n’en avez aucun.'],
])('%i livres remplacés par %i', (current, incoming, message) => {
  expect(replaceMessage(current, incoming)).toBe(message);
});
