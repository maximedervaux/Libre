# Tests

## Lancer

```sh
npm test                                  # jest, en TZ=Europe/Paris
npm test -- src/readings/stats.test.ts    # un fichier
npm test -- -t 'changement d’heure'       # par nom
npm run check                             # types + lint + tests, comme le hook
```

46 fichiers de test, environ 480 tests, moins de 2 s.

## Configuration

- Preset `jest-expo` (dans `package.json`, clé `jest`). Pas de fichier `jest.config`.
- `TZ=Europe/Paris` est fixé par `jest.config.js`, et non dans le script npm, que cmd.exe ne sait pas lancer. Sous Windows, `TZ` n'est pas fixé (la bibliothèque C ne comprend pas « Europe/Paris » et SQLite passerait en UTC) : Windows doit être à l'heure de Paris, sinon Jest s'arrête avec un message. Les cas de minuit et de changement d'heure (`toLocalDate`, `addDays`, `mondayOf`, séance qui commence avant minuit) en dépendent. `npx jest` seul l'applique aussi.
- `tsconfig.json` déclare `types: ["jest", "node"]` (nécessaire avec TypeScript 6).
- ESLint relâche ses règles dans `src/test/**` et `**/*.test.ts` : `as`, `!`, `async` sans `await` et `max-lines` y sont permis.

## Ce qui est testé

La logique, pas les écrans : réglages, succès, finitions, clé et appels d'IA, ISBN, scan, Open Library, BnF, recherche, genres, livres, couvertures, photos, recadrage, lectures, statistiques, minuteur, notes, classements, activité, carrousel, totaux, sauvegarde, dates, thème (contrastes), transactions, `useOnce`, `useQuery`. Les composants React ne sont pas rendus en test ; leur logique est extraite en fonctions pures (`createOnce`, `createLoader`, `carouselLayout`, `cropRect`, `faceTransform`…) pour l'être.

## Outils

### Base réelle en mémoire : `openTestDb`

[src/test/openTestDb.ts](../../src/test/openTestDb.ts) ouvre une base `:memory:` avec `node:sqlite` (`DatabaseSync`), implémente l'interface `Db` et lance `migrate`. Le vrai SQL tourne : contraintes `CHECK`, `ON DELETE CASCADE`, `json_each`, `->>`. Une base neuve par test, dans `beforeEach`.

### Système de fichiers en mémoire : `memoryFileSystem`

[src/test/memoryFileSystem.ts](../../src/test/memoryFileSystem.ts) remplace ce qu'utilisent couvertures et photos : `File`, `Directory`, `Paths` (`file:///document`, `file:///cache`), `disk` (Map uri → contenu), `folders`, `resetDisk()`. `File.downloadFileAsync` est un `jest.fn` qui écrit `'downloaded'` ; on le fait rejeter pour simuler un refus : `mockRejectedValueOnce(new Error('response has status: 429'))`.

```ts
jest.mock('expo-file-system', () => jest.requireActual<object>('../test/memoryFileSystem'));
```

### Réponses réseau

- `fetch` : `jest.spyOn(globalThis, 'fetch').mockResolvedValue({ ok, text: async () => body } as Response)`, puis `jest.restoreAllMocks()` dans `afterEach`. On vérifie aussi l'adresse appelée (seul l'ISBN part).
- Notices BnF réelles enregistrées dans [src/test/bnf/](../../src/test/bnf/) (`asterix`, `empty`, `madeleines`, `onePiece67`, `redRising`, `troneDeFer`), lues avec `readFileSync`.
- Délais : `jest.useFakeTimers()` puis `jest.useRealTimers()` dans `afterEach`.
- Module voisin : `jest.mock('./lookup', () => ({ bnfCover: async () => undefined }))` pour isoler `covers.ts`.

### IA : aucun réseau, aucun coffre réel

Les tests de `src/ai/` n'ouvrent jamais de connexion et ne touchent jamais au Keychain. Tout est injecté en paramètre, avec des valeurs par défaut réelles :

| Dépendance | Injection | Exemple |
|---|---|---|
| `fetch` (OpenAI, Gemini) | `fetchFn?: FetchFn` (`(url, init) => Promise<Response>`) dans `fetchJson`, `postJson`, `askOpenAi`, `askGemini`, `listModels`, `recommend` | `ask.test.ts` : un faux qui vérifie l'adresse et l'en-tête, rend une `Response` ; un autre qui ne répond jamais pour tester l'annulation |
| client du SDK Anthropic | `makeClient` (`askAnthropic`, `listAnthropicModels`) ou `anthropic` (`listModels`, `recommend`) : une fabrique `key => client` | `{ beta: { messages: { create } } }` ou `{ models: { list } }` ; une vraie erreur du SDK se fabrique avec `new Anthropic.AuthenticationError(401, …)` |
| coffre | `vault?: Vault` (`saveKey`, `readKey`, `deleteKey`, `recommend`, `canRecommend`) | `fakeVault()` sur une `Map` ; on remplace `remove` par un rejet pour tester l'ordre de `deleteKey` |
| annulation | `signal?: AbortSignal` | un `AbortController` annulé avant ou pendant l'appel |

- La clé de test est factice et reconnaissable (`sk-LIBREFAKE-0000-TEST9876`) : les tests vérifient par exemple qu'elle n'est pas dans l'adresse d'une requête et que l'erreur du SDK, qui la contient, ne ressort pas.
- Une note piège (`NOTE-PIEGE-…`) est enregistrée avec `saveNote` ; le test vérifie qu'elle n'est ni dans le prompt (`prompt.test.ts`) ni dans le corps envoyé (`recommend.test.ts`).
- Les réponses de fournisseurs sont de petits objets écrits à la main (refus, texte coupé, `API_KEY_INVALID`…), lus par les `read…Answer` / `read…Models`, qui sont des fonctions pures.
- Un test d'IA qui lance un vrai `fetch` est un bug : l'importer sans `fetchFn` ferait appeler `globalThis.fetch`.
- Succès : `TZ=Europe/Paris` donne les cas d'« Oiseau de nuit » (`computeTime.test.ts` coupé de `compute.test.ts` pour rester sous 150 lignes).

### Dates fixes

Toujours passer un `now` explicite (`new Date('2026-12-17T10:00:00Z')`) aux fonctions de domaine. Ne jamais dépendre de l'horloge réelle.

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
