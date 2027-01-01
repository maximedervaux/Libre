# Conventions

## TypeScript et ESLint

[tsconfig.json](../../tsconfig.json) : `strict`, `noUncheckedIndexedAccess` (un `tableau[i]` est `T | undefined`). [eslint.config.js](../../eslint.config.js) : `eslint-config-expo` + `typescript-eslint` `recommendedTypeChecked` (lint typé, `projectService`), et :

| Règle | Effet hors tests |
|---|---|
| `@typescript-eslint/consistent-type-assertions: { assertionStyle: 'never' }` | `x as T` et `<T>x` interdits. `as const` reste permis. |
| `@typescript-eslint/no-non-null-assertion` | `x!` interdit |
| `@typescript-eslint/no-explicit-any` (dans `recommended`) | `any` interdit |
| `max-lines: ['warn', 150]` | avertissement, mais `--max-warnings 0` le rend bloquant |

Dans `src/test/**` et `**/*.test.ts`, `as`, `!`, `require-await` et `max-lines` sont relâchés.

À faire à la place :

| Au lieu de | Écrire | Exemple |
|---|---|---|
| `JSON.parse(x) as Backup` | `unknown`, puis gardes de type et reconstruction champ par champ | `parseBackup`, `isRecord` ([guards.ts](../../src/shared/guards.ts)) |
| `value as string[]` | `Array.isArray(value)` puis `const items: unknown[] = value` | `namesOf` dans `openLibrary.ts` |
| validation qui lève | fonction `asserts` | `check(valid): asserts valid` dans `parseValues.ts` |
| `arr[0]!` | `?.`, `??`, valeurs par défaut de déstructuration | `const [year = 0, month = 0] = …` dans `dates.ts` |
| `row as Book` | générique de la requête | `db.getFirstAsync<Book>(…)` |
| paramètre de route `as string` | `typeof params.id === 'string' ? params.id : ''` | tous les écrans |
| `catch (e: any)` | `reason instanceof Error ? reason.message : …` | `BookForm` |

Un seul `@ts-expect-error` dans le projet (`RankingList`, type de `panGesture` dans `react-native-reorderable-list`) ; il porte sa raison. Aucun `eslint-disable`.

## Fichiers, langues, dépendances

- Un fichier par responsabilité, **moins de 150 lignes**. Au-delà, découper (ex. `TabBar` / `TabParts`, `photos` / `photoDraft` / `coverFiles`).
- **Code, noms et commentaires en anglais ; interface en français.** Les noms de routes sont en français (`/bibliotheque`, `/ranger`, paramètre `etape`) car ce sont des adresses visibles.
- Typographie française dans l'interface : apostrophe courbe `’`, guillemets « », espace avant `:`, points de suspension `…`. On dit « ajouter un temps », jamais « noter un temps » (« note » est réservé aux notes écrites).
- Commentaires : courts, ils disent pourquoi, pas quoi.
- Dépendances : `npx expo install <paquet>`, versions stables seulement, compatibles Expo Go (seule exception : `expo-dev-client`, outil de l'app de développement). Pas de dépendance qui ne serve pas une fonction de la spec. Lire les types dans `node_modules` ou la doc Expo du SDK 58 (`https://docs.expo.dev/versions/v58.0.0/`), pas de mémoire : les API changent à chaque SDK.

## Commits

Français, courts, minuscule après le préfixe, sans point final. Un commit par changement cohérent ; un corps en liste si besoin.

```
feat: couverture en photo
fix: une seule question au double tap sur « Ne pas enregistrer »
fix: l'import garde couvertures et photos, téléchargement direct
docs: transaction partagée et raison de ne pas utiliser withExclusiveTransactionAsync
chore: retire favicon et splash-icon, que rien n'utilise
test: lecture d'un livre inconnu, tests des couvertures séparés
```

## Hooks maison

| Hook | Fichier | Résout | Quand l'utiliser |
|---|---|---|---|
| `useQuery(load)` | [useQuery.ts](../../src/shared/useQuery.ts) | lire la base à chaque focus d'écran ; ignorer une réponse périmée ; envoyer une erreur de lecture à l'`ErrorBoundary` | toute lecture d'écran. `load(db)` doit être stable (`useCallback` si elle dépend d'un paramètre). `reload()` relit (sans effet hors focus). `change(write)` pour une écriture déjà affichée (classement glissé) : relit après la dernière écriture, même si elle échoue. |
| `createLoader` | même fichier | logique de `useQuery`, testable sans React | ne pas l'utiliser directement dans un écran |
| `useOnce(reusable?)` / `createOnce` | [useOnce.ts](../../src/shared/useOnce.ts) | double tap : un verrou synchrone (pas un état) que deux appuis rapides ne franchissent pas | toute action qui écrit. Par défaut, le verrou reste après une réussite (l'écran se ferme) ; levé après un échec. `reusable` pour un écran qui reste ouvert (export, prise de photo). `busy` désactive le bouton. |
| `useKeyboardFocus()` | [useKeyboardFocus.ts](../../src/shared/useKeyboardFocus.ts) | clavier ouvert : réduire la zone qui défile et amener au milieu le champ (`centreField`), ou l'endroit touché dans une note plus haute que la place libre | réservé à `Screen`, déjà branché pour tous les formulaires |
| `useLeaveGuard(edited, busy)` | [useLeaveGuard.ts](../../src/shared/useLeaveGuard.ts) | perdre une saisie en revenant en arrière ; fermer l'écran du dessous pendant un enregistrement | formulaires. Demande « Abandonner les modifications ? » si `edited` ; bloque le retour si `busy` (flèche, geste iOS, bouton Android : la pile refuse de retirer l'écran). Seulement sur un écran de la pile, jamais dans un onglet : changer d'onglet ne retire rien. Renvoie `leaveNow()` pour sortir sans question après un enregistrement. |
| `useReloadOnReturn(reload)` | [useReloadOnReturn.ts](../../src/shared/useReloadOnReturn.ts) | le jour a pu changer pendant que l'app dormait | écrans qui affichent « aujourd'hui » ou « cette semaine » (Accueil, Profil). `reload` stable. |
| `useCameraAccess()` | [useCameraAccess.ts](../../src/shared/useCameraAccess.ts) | demander la caméra une fois, relire au retour des réglages | scan et photo |
| `useTimer()` | [TimerProvider.tsx](../../src/timer/TimerProvider.tsx) | un seul minuteur, actions en file, relecture après chacune | tout ce qui touche au minuteur ; `reload()` après un changement fait ailleurs (livre renommé ou supprimé, import) ; `latest()` pour lire le minuteur dans un écran, appuis de la notification compris |
| `useTypeface()` | [useTypeface.tsx](../../src/shared/useTypeface.tsx) | la police de toute l'app, habituelle ou adaptée si le lecteur l'a cochée | calculer une hauteur ou une largeur d'après un texte, avec `lineOf` ; `Text.tsx` et `Field` s'occupent du reste |
| `useProgressMode()` | [useProgressMode.tsx](../../src/notes/useProgressMode.tsx) | un seul choix pages / pourcentage pour toutes les progressions, écran du dessous compris | afficher une progression ; `accessibility` se pose sur l'élément que lit le lecteur d'écran (la carte entière sur l'accueil) |

## Pièges déjà rencontrés

Chacun a coûté un correctif ; garder la protection en place.

| Piège | Protection | Où |
|---|---|---|
| Le même code-barres signalé plusieurs fois par seconde | `createScanHandler` ne laisse passer qu'un ISBN | `scanHandler.ts` |
| Double tap qui enregistre deux fois | `useOnce` (verrou synchrone) ; `router.navigate` au lieu de `push` ; `useRef` pour ne pas ouvrir deux alertes iOS (`asking`) ; délai après ouverture (`ranger.tsx`, 400 ms) ou après suppression (`ReadingHistory`, 600 ms) | formulaires, `TimerControls`, `SessionForm` |
| Deux transactions en même temps sur la seule connexion | `inTransaction`, jamais imbriquée ; `insertReading` sans transaction pour `finishTimer` | `transaction.ts`, voir [donnees.md](donnees.md) |
| Couverture écrasée par un téléchargement arrivé tard | nom propre aux téléchargements (`<id>-web.jpg`), `UPDATE … WHERE cover IS NULL`, fichier effacé si la base a changé ; `savePhoto` en compare-et-échange | `covers.ts`, `photos.ts` |
| Photo confondue avec un téléchargement | une photo est `photos/<id>.<ms>.jpg`, jamais `<id>.jpg` (nom des anciens téléchargements, que `relinkCovers` relie ou efface) | `coverFiles.ts`, `photos.ts` |
| Brouillon de photo orphelin | effacé en quittant `/couverture` ou `/nouveau` sans l'utiliser, ou si l'écran est quitté pendant le recadrage | `couverture.tsx`, `nouveau.tsx`, `CoverCamera.tsx` |
| Lecture notée peu après minuit tombant la veille (UTC) | jour local via `toLocalDate` ; tests en `TZ=Europe/Paris` | `dates.ts` |
| Jour calculé à l'ouverture d'un panneau resté ouvert après minuit | « Aujourd'hui » / « Hier » restent des mots jusqu'à l'enregistrement | `timeChoice.ts` |
| Minuteur oublié la nuit, horloge reculée | durée plafonnée à 24 h, jamais négative, modifiable ; alerte au-delà de 3 h | `timer.ts`, `SessionForm.tsx` |
| Pause faite sur la notification, vue par l'app plus tard : durée fausse | les appuis sont appliqués à leur heure avant toute action et toute lecture (`latest`) ; un écran n'appelle pas `getTimer` pour une durée | `timerActions.ts` |
| Annuler un minuteur démarré entre-temps | suppression ciblée par `startedAt` | `timer.ts` |
| Réponse réseau arrivée après qu'on a corrigé un champ ou l'ISBN | `withEdits` ; état `corrected` dans `/nouveau` ; `key={isbn}` pour repartir de zéro | `bookValues.ts`, `nouveau.tsx` |
| Ancienne lecture qui écrase une plus récente | `createLoader` ne livre que la dernière lecture, rien après `stop` | `useQuery.ts` |
| Livre classé qui change de genre ou repasse « en cours » | `updateBook` et `setStatus` effacent les rangs concernés ; `forgetUnranked` | `books.ts`, `ranking.ts` |
| Glissement qui se termine pendant qu'on change de classement | `key` par classement sur `RankingList` ; boutons désactivés pendant un glissement | `classement.tsx`, `ranger.tsx` |
| Recherche sans accents ni apostrophe courbe | `normalizeText` (NFD, minuscules, `’` → `'`), filtre en JS car `LIKE` ne gère pas les accents | `text.ts`, `search.ts` |
| Import qui laisse la base à moitié remplacée | validation complète avant écriture, une seule transaction, minuteur refusé, retour bloqué, import abandonné si l'écran a été quitté avant la fin de la confirmation | `backup/*` |
| Image coupée prise pour une couverture (app tuée sur Android) | télécharger dans `cache/covers/`, déplacer une fois complète, puis seulement écrire en base ; de même pour les photos d'une sauvegarde, par `cache/imported/` | `covers.ts`, `backupPhotos.ts` |
| Trop de couvertures demandées après un import | une à la fois, pause de 3 s, arrêt sur 429, après trois 403 de suite ou hors ligne, reprise au lancement suivant | `reloadCovers.ts` |
| Accents perdus dans un CSV de Babelio (Windows-1252) | lire `bytes()`, jamais `text()`, puis `decodeText` | `import/decode.ts` |
| `normalizeText` colle deux mots séparés par un accent grave seul (« Date d`entrée ») : c'est un `Diacritic` | `words` le remplace d'abord par une espace | `import/values.ts` |
| `Progress.tsx` à côté de `progress.ts` : sous Windows et macOS, `./Progress` trouve les deux | deux fichiers d'un dossier ne diffèrent jamais par la seule casse | `ProgressBar.tsx` |
| Reconstruire une table référencée : `DROP TABLE` efface en cascade, et `PRAGMA foreign_keys` est ignoré sans erreur dans une transaction | clés étrangères coupées avant la transaction, relues dedans, remises dans un `finally` | `migrations.ts`, voir [donnees.md](donnees.md) |
| Android dessine un carré malgré `borderRadius` quand un fond arrive sur une vue qui n'en avait pas | `key={String(selected)}` sur une vue intérieure, pas sur le `Pressable` (il perdrait le focus du lecteur d'écran) | `WeekChart.tsx`, `StatusPicker.tsx` |
| iOS ignore `selectTextOnFocus` quand le focus vient d'`autoFocus` : le champ s'ouvre sans sélection | `setSelection` dans `onFocus`, sur iOS | `PageField.tsx` |
| Très grande police qui cache un bouton | hauteurs calculées avec `fontScale`, textes qui passent à la ligne | voir [ui.md](ui.md) |
| Champ caché par le clavier dans l'app installée sur Android, alors que tout va bien dans Expo Go : l'un pose le clavier par-dessus l'écran, l'autre réduit l'écran | la partie couverte est mesurée, jamais supposée ; juger le clavier sur un APK, pas dans Expo Go | `useKeyboardFocus.ts` |
| Metro ne voit pas les fichiers modifiés dans un worktree (watchman surveille la racine du dépôt principal : « Recrawled… ») ; un « Reload » sert l'ancien bundle (`Bundled … (1 module)`) | relancer `npm start -- --clear` (avec `--port` si besoin) après les modifications, avant de juger une capture ; au besoin `watchman watch-del` puis `watch-project` sur le dossier | [demarrer.md](demarrer.md) |
| `Redirect` dans le layout racine : le navigateur n'est pas monté | rediriger depuis `(tabs)/_layout.tsx` ; un lien profond saute alors la présentation | [architecture.md](architecture.md) |
