import type { SourceId } from './sources';

/** How to get the file. Words of the sites are quoted only when they are known for sure. */
export const GUIDES: readonly { id: SourceId; name: string; steps: string[] }[] = [
  {
    id: 'babelio',
    name: 'Babelio',
    steps: [
      'Dans un navigateur, connectez-vous sur babelio.com.',
      'Ouvrez la liste de vos livres et cherchez le lien d’export, souvent en bas de la page.',
      'Enregistrez le fichier CSV sur ce téléphone.',
    ],
  },
  {
    id: 'goodreads',
    name: 'Goodreads',
    steps: [
      'Sur un ordinateur, connectez-vous sur goodreads.com : l’app ne permet pas d’exporter.',
      'Ouvrez « My Books », puis « Import and export », puis « Export Library ».',
      'Téléchargez le fichier CSV quand son lien apparaît, et envoyez-le sur ce téléphone.',
    ],
  },
  {
    id: 'storygraph',
    name: 'StoryGraph',
    steps: [
      'Dans un navigateur, connectez-vous sur app.thestorygraph.com.',
      'Dans la gestion de votre compte, demandez l’export de vos données.',
      'Quand il est prêt, enregistrez le fichier CSV sur ce téléphone.',
    ],
  },
];
