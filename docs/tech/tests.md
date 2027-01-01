# Tests

## Lancer

```sh
npm test                                  # jest, en TZ=Europe/Paris
npm test -- src/readings/stats.test.ts    # un fichier
npm test -- -t 'changement d’heure'       # par nom
npm run check                             # types + lint + tests + gardes, comme le hook
```

79 fichiers de test, 1159 tests, quelques secondes (3 s sur macOS).

## Configuration

- Preset `jest-expo`, dans [jest.config.js](../../jest.config.js).
- `TZ=Europe/Paris` est fixé par `jest.config.js`, et non dans le script npm, que cmd.exe ne sait pas lancer. Sous Windows, `TZ` n'est pas fixé (la bibliothèque C ne comprend pas « Europe/Paris » et SQLite passerait en UTC) : Windows doit être à l'heure de Paris, sinon Jest s'arrête avec un message. Les cas de minuit et de changement d'heure (`toLocalDate`, `addDays`, `mondayOf`, séance qui commence avant minuit) en dépendent. `npx jest` seul l'applique aussi.
- `tsconfig.json` déclare `types: ["jest", "node"]` (nécessaire avec TypeScript 6).
- ESLint relâche ses règles dans `src/test/**` et `**/*.test.ts` : `as`, `!`, `async` sans `await` et `max-lines` y sont permis.

## Ce qui est testé

La logique, pas les écrans : réglages, succès et leur aperçu, finitions, ISBN, scan, Open Library, BnF, recherche, genres, livres, couvertures, photos, recadrage, lectures, statistiques, minuteur, notes, progression, classements, activité, carrousel, totaux, sauvegarde, dates, thème (contrastes), présentation (textes, poses du livre, démos, passage d'une page à l'autre, mise en page), transactions, `useOnce`, `useQuery`, police (tailles, interlignes, choix), nouveautés. Les composants React ne sont pas rendus en test ; leur logique est extraite en fonctions pures (`createOnce`, `createLoader`, `carouselLayout`, `cropRect`, `faceTransform`, `keptInstants`…) pour l'être.

## Outils

### Fichiers d'autres apps

[src/test/import/](../../src/test/import/) : un court CSV inventé par source, au format vérifié (`babelio.csv` est en Windows-1252 : ne pas l'enregistrer en UTF-8).

### Base réelle en mémoire : `openTestDb`

[src/test/openTestDb.ts](../../src/test/openTestDb.ts) ouvre une base `:memory:` avec `node:sqlite` (`DatabaseSync`), implémente l'interface `Db` et lance `migrate`. Le vrai SQL tourne : contraintes `CHECK`, `ON DELETE CASCADE`, `json_each`, `->>`. Une base neuve par test, dans `beforeEach`. `openEmptyDb` donne la même base sans aucune table, à remplir comme une ancienne version avant `migrate`. [oldDatabases.ts](../../src/test/oldDatabases.ts) le fait : `openV1`, `openV12` et `openV14`, 300 livres avec lectures, notes, minuteur et réglages, et `dump` pour tout comparer.

### Système de fichiers en mémoire : `memoryFileSystem`

[src/test/memoryFileSystem.ts](../../src/test/memoryFileSystem.ts) remplace ce qu'utilisent couvertures et photos : `File`, `Directory`, `Paths` (`file:///document`, `file:///cache`), `disk` (Map uri → contenu), `folders`, `resetDisk()`. `File.downloadFileAsync` est un `jest.fn` qui écrit `'downloaded'` ; on le fait rejeter pour simuler un refus : `mockRejectedValueOnce(new Error('response has status: 429'))`.

```ts
jest.mock('expo-file-system', () => jest.requireActual<object>('../test/memoryFileSystem'));
```

### Réponses réseau

- `fetch` : `jest.spyOn(globalThis, 'fetch').mockResolvedValue({ ok, text: async () => body } as Response)`, puis `jest.restoreAllMocks()` dans `afterEach`. On vérifie aussi l'adresse appelée (seul l'ISBN part).
- Réponse Open Library réelle, raccourcie : [src/test/openLibrary/dune.json](../../src/test/openLibrary/dune.json).
- Notices BnF réelles enregistrées dans [src/test/bnf/](../../src/test/bnf/) (`asterix`, `empty`, `madeleines`, `onePiece67`, `redRising`, `troneDeFer`), lues avec `readFileSync`.
- Délais : `jest.useFakeTimers()` puis `jest.useRealTimers()` dans `afterEach`.
- Module natif de la notification : `jest.mock('./lockScreen', …)` dans `timerActions.test.ts`, avec un faux téléphone (appuis en attente, autorisation) et `jest.useFakeTimers({ now })`. Sans ce mock, il est absent, comme dans Expo Go.
- Module voisin : `jest.mock('./lookup', () => ({ bnfCover: async () => undefined }))` pour isoler `covers.ts`.

### Parcours Maestro

[.maestro/](../../.maestro/), lancés par la CI ([pipeline.md](pipeline.md)). `minuteur.yaml` pilote le minuteur depuis la notification, app ouverte puis fermée par Android (`killApp` ; `stopApp` retirerait la notification). `ecran-verrouille.yaml` verrouille le téléphone, puis pilote la séance affichée par-dessus. `police.yaml` coche la police adaptée et passe par le Profil puis l'écran Réglages, et photographie l'accueil, les Réglages, le Profil et une fiche. `mise-a-jour/apres.yaml` reçoit la version d'origine (`ANCIENNE`, de `mise-a-jour.sh`) pour savoir si la feuille des nouveautés doit venir. `launchApp` accorde tout par défaut, mais seulement ce qui est listé dès qu'il y a un bloc `permissions` : un parcours qui appuie sur « Lire » y met `notifications: allow`, sinon la fenêtre d'Android couvre l'app.

### Contrastes

[src/test/contrast.ts](../../src/test/contrast.ts) : `contrast(a, b)` et `luminance(hex)` (WCAG), pour `theme.test.ts` et `pages.test.ts`.

### Dates fixes

Toujours passer un `now` explicite (`new Date('2026-12-17T10:00:00Z')`) aux fonctions de domaine. Ne jamais dépendre de l'horloge réelle.

Succès : `TZ=Europe/Paris` donne les cas d'« Oiseau de nuit » (`computeTime.test.ts`, coupé de `compute.test.ts` pour rester sous 150 lignes). Les succès ajoutés après les neuf premiers sont dans `computeMore.test.ts`, chacun juste avant et à sa limite.

## Écrire un nouveau test

1. Fichier `<module>.test.ts` à côté du module, jamais dans `src/app/`.
2. Noms de tests en français, qui disent le comportement attendu (« lire un livre « à lire » le passe « en cours » »).
3. Base : `openTestDb()` dans `beforeEach`. Fichiers : mock de `expo-file-system` + `resetDisk()`. Réseau : espion sur `fetch`.
4. Un test par règle de la spec ou par piège connu (double tap, minuit, horloge reculée, couverture écrasée…).
5. Si le code à tester est dans un composant, extraire d'abord une fonction pure dans un `.ts` du domaine.
6. `npm run check` avant de committer.

## Exemple réel

Extrait de [src/readings/readings.test.ts](../../src/readings/readings.test.ts) :

```ts
import { addBook, getBook, setStatus } from '../books/books';
import type { Db } from '../shared/db';
import { openTestDb } from '../test/openTestDb';
import { addReading, deleteReading, listReadings } from './readings';

const now = new Date('2026-12-17T10:00:00Z');

let db: Db;
let a: string;
let b: string;
beforeEach(async () => {
  db = await openTestDb();
  a = (await addBook(db, { title: 'A', author: '', genre: null, isbn: '' }, now)).id;
  b = (await addBook(db, { title: 'B', author: '', genre: null, isbn: '' }, now)).id;
});

test('lire un livre « à lire » le passe « en cours », un livre terminé le reste', async () => {
  await setStatus(db, b, 'finished', now);
  for (const id of [a, b]) await addReading(db, id, '2026-12-17', 10, now);
  expect((await getBook(db, a))!.status).toBe('reading');
  expect((await getBook(db, b))!.status).toBe('finished');
});

test('livre inconnu : refusé, rien n’est enregistré', async () => {
  await expect(addReading(db, 'inconnu', '2026-12-17', 10, now)).rejects.toThrow('FOREIGN KEY');
  expect(await listReadings(db, 'inconnu')).toEqual([]);
});
```

Le second test vérifie la vraie contrainte SQLite (`FOREIGN KEY`) : c'est l'intérêt de `node:sqlite` plutôt qu'un faux.

Pour une fonction pure, un `test.each` suffit, comme dans [suggestPosition.test.ts](../../src/ranking/suggestPosition.test.ts).
