# Architecture

## Couches

```
src/app/*            écrans : lisent avec useQuery, appellent, affichent
   │
src/<domaine>/*.tsx  composants du domaine (formulaires, listes, cartes)
   │
src/<domaine>/*.ts   logique pure et SQL : fonctions qui prennent db: Db et now: Date
   │
src/shared/          Db, transactions, dates, texte, réseau, thème, composants communs
```

Règles :
- Le SQL n'apparaît que dans les fichiers `.ts` des domaines (et `shared/db.ts`). Un écran n'écrit pas de SQL.
- Les fonctions de domaine reçoivent `db: Db` et, si elles datent quelque chose, `now: Date`. Elles ne lisent ni l'horloge ni un contexte React : on les teste avec une base en mémoire et une date fixe. L'écran passe `useSQLiteContext()` et `new Date()`.
- Les appels réseau passent par [`request`](../../src/shared/request.ts), qui ne rejette jamais (voir [reseau-et-vie-privee.md](reseau-et-vie-privee.md)).
- Tests à côté du module (`isbn.ts` / `isbn.test.ts`). Jamais dans `src/app/`, où chaque fichier devient une route.

## Dossiers de `src/`

| Dossier | Rôle | Fichiers clés |
|---|---|---|
| `achievements/` | Succès calculés, célébration, aperçu | `catalog` (`ACHIEVEMENTS`, dont la table est dans `firstSteps` et `longRun`), `compute` (`computeUnlocked`), `celebrate` (`newlyUnlocked`, `markCelebrated`, `markAllCelebrated`), `preview` (`previewAchievements`), `AchievementSheet`, `AchievementPreview`, `AchievementList`, `AchievementItem` |
| `app/` | Routes Expo Router, un fichier par écran | voir « Routes » |
| `backup/` | Export JSON, validation, import | `createBackup`, `parseBackup`, `restoreBackup`, `exportFile`, `replaceMessage`, `importFile`, `reminder`, `BackupReminder`, `BackupSection` |
| `book3d/` | Livre en 3D et halo, sans moteur 3D | `faceTransform` (matrices, worklet), `BookFace`, `Front`, `Book3D`, `Inside`, `Halo`, `Edge`, `Ribbon`, `finish`, `FinishProvider` |
| `books/` | Livres, ISBN, recherche Open Library et BnF, couvertures, photo | `books`, `isbn`, `scanHandler`, `openLibrary`, `bnf`, `bnfPages`, `lookup`, `covers`, `reloadCovers`, `coverFiles`, `photos`, `photoDraft`, `coverPhoto`, `search`, `bookValues`, `rowHeight`, `StatusPicker`, `statusRows` |
| `genres/` | Deviner, lister, résoudre un genre | `guessGenre` (`DEFAULT_GENRES`), `genres`, `GenrePicker` |
| `home/` | Accueil : livres en cours, activité, feuilles | `activity`, `cardLabel`, `carousel`, `CurrentBooks`, `BookCard`, `CarouselDots`, `ActivityList`, `HomeSheets`, `sheets` (`sheetToShow`) |
| `import/` | Bibliothèque exportée de Babelio, Goodreads ou StoryGraph | `decode` (UTF-8 ou Windows-1252), `csv`, `values`, `sources` (colonnes de chaque app), `identity` (id sans ISBN), `library` (un livre par id), `readFile` (`readImportFile`), `importBooks` (`newBooks`, `importBooks`), `summary`, `steps`, `SourceSteps`, `ImportPreview` |
| `notes/` | Notes, page en cours et progression | `notes`, `progress`, `progressMode`, `useProgressMode`, `NoteInputs`, `NoteList`, `NoteRow`, `PageField`, `PageForm`, `BookProgress`, `ProgressBar`, `ResumeCard` |
| `onboarding/` | Présentation du premier lancement | `pages` (textes), `poses`, `timing`, `clock` (démos, fonctions pures), `layout`, `shelf`, `textFit`, `useDemo` (horloge), `Onboarding`, `OnboardingPage`, `PagerControls`, `demos/*` |
| `profile/` | Chiffres et finitions du Profil | `totals`, `TotalCards`, `sideBySide`, `GenreCounts`, `FinishPreview`, `FinishPicker` |
| `ranking/` | Classements général et par genre | `ranking`, `suggestPosition`, `RankingList`, `RankingRow`, `UnrankedList` |
| `readings/` | Temps de lecture et statistiques | `readings`, `stats`, `week`, `timeChoice`, `AddTimeForm`, `DurationPicker`, `DayPicker`, `ReadingHistory`, `WeekChart`, `YearGrid`, `recap` (`recapOf`), `BookRecap`, `RecapSheet` |
| `report/` | Signaler un problème par e-mail | `report` (texte et adresse `mailto:`), `lastError` (`recordCrashes`, `saveError`, fichier `last-error.txt`), `sendReport` |
| `shared/` | Base, transactions, dates, texte, réseau, hooks, thème | `db`, `migrations`, `settings`, `transaction`, `dates`, `text`, `guards`, `request`, `useQuery`, `useOnce`, `useLeaveGuard`, `useReloadOnReturn`, `leave`, `useCameraAccess`, `theme`, `choice` (`createChoice`), `typeface`, `typefaceChoice`, `useTypeface`, `dyslexicFont`, `appVersion` |
| `shared/ui/` | Composants communs | voir [ui.md](ui.md) |
| `test/` | Outils de test | `openTestDb`, `oldDatabases`, `memoryFileSystem`, `bnf/*.xml`, `openLibrary/dune.json` |
| `timer/` | Minuteur et fin de séance | `timer`, `timerActions` (file des actions), `session`, `saveSession` (ordre des écritures de fin), `TimerProvider`, `TimerBar`, `TimerControls`, `BookTimer`, `SessionForm`, `SessionMinutes`, `SessionDetails` ; notification : `lockScreen` (accès au module natif), `lockScreenSession`, `applyLockScreenActions`, `useLockScreen`, `FinishPressed` ; écran verrouillé : `LockedSession`, `useLocked` |
| `whatsNew/` | Nouveautés d'une mise à jour | `news` (`RELEASES`, `unseenNews`, `completeOnboarding`), `NewsSheet` |

## Dossier `modules/`

Code natif du projet, en modules Expo locaux. L'autolinking les trouve seul (dossier `modules/` par défaut) : rien à déclarer dans `package.json`.

| Fichier de `modules/reading-notification/` | Rôle |
|---|---|
| `expo-module.config.json` | Android seulement (`platforms`), classe Kotlin à charger |
| `android/src/main/AndroidManifest.xml` | `POST_NOTIFICATIONS`, `ActionReceiver` et `FinishActivity`, non exportés |
| `ReadingNotificationModule.kt` | l'interface vue par le JS, la demande d'autorisation, l'événement `onAction` |
| `ReadingTimer.kt` | point d'entrée unique, sous verrou : `show`, `hide`, appui sur un bouton, lecture des appuis |
| `ReadingNotification.kt` | canal « Minuteur de lecture » et notification, boutons compris |
| `ActionReceiver.kt` | « Pause » et « Reprendre », sans ouvrir l'app |
| `FinishActivity.kt` | « Terminer » : pause, puis ouvre l'app |
| `OverLock.kt` | l'app par-dessus l'écran verrouillé pendant une séance : cache l'app dès que l'écran s'éteint, événement `onLockChange`, déverrouillage |
| `ReadingNotificationPackage.kt` | à chaque création de l'activité, la remet derrière le verrouillage |
| `SessionStore.kt` | `SharedPreferences` : séance affichée et appuis en attente |
| `Session.kt`, `PendingActions.kt` | logique pure : temps écoulé, effet d'un bouton, file des appuis |
| `index.ts` | types de l'interface et `requireOptionalNativeModule` : `null` sans le module |

Seul [src/timer/lockScreen.ts](../../src/timer/lockScreen.ts) importe ce module. Sans lui (Expo Go, iPhone, tests), ses fonctions ne font rien. Le branchement au minuteur est dans [flux.md](flux.md), parcours 3.

### Fonctionnement de la notification

- **Aucun code ne tourne** : Android fait défiler le temps depuis `when` (maintenant − temps écoulé). Pas de service au premier plan.
- **Un appui, app ouverte ou fermée** : la notification change tout de suite, puis la séance et `{ action, at }` sont écrits ensemble (`commit`), puis `onAction` part si le JS tourne. Le module ne touche jamais à SQLite : le JS lit `takePendingActions()`, qui rend et vide la file sous le même verrou, et décide de ce qu'il ignore.
- **« Terminer » passe par une activité** : depuis Android 12, un receiver lancé par une notification ne peut pas en ouvrir une. `FinishActivity` n'affiche rien et a sa propre tâche. Téléphone verrouillé, Android ne la lance qu'après le déverrouillage : l'heure enregistrée est alors celle du déverrouillage, pas celle de l'appui. « Pause » garde l'heure exacte. Si le lecteur renonce à déverrouiller, la séance continue.
- **« Terminer » n'ouvre pas `libre://seance`** : ce lien resterait celui de la tâche de l'app, et rouvrirait l'écran de fin aux retours suivants. L'app s'ouvre comme depuis son icône ; le JS trouve `finish` parmi les appuis et va lui-même à `/seance` (`FinishPressed`).
- **Changement d'heure du téléphone** : tout est en heure murale, comme `timer.ts`. Le chronomètre affiché continue sans saut, et suit la nouvelle heure à la prochaine mise à jour. Une horloge reculée n'enlève rien, une horloge avancée compte en trop. Le fuseau et l'heure d'été n'y changent rien.
- **Notification balayée** (possible depuis Android 14, téléphone déverrouillé), autorisation refusée ou canal coupé : Android ignore l'affichage sans erreur, la séance continue. Une notification balayée revient au prochain `show`.
- `setLocalOnly` : le titre ne part pas vers une montre.

## Arbre des composants racine

[src/app/_layout.tsx](../../src/app/_layout.tsx) :

```
GestureHandlerRootView
└─ SQLiteProvider databaseName="libre.db" onInit={migrate}
   └─ TypefaceProvider               (police de toute l'app ; ne rend rien avant de la connaître)
      └─ TimerProvider               (un seul minuteur, visible partout)
         └─ FinishProvider           (finition portée par tous les livres 3D)
            └─ ProgressModeProvider  (progression en pages ou en pourcentage)
               ├─ Stack              (en-tête papier, sans ombre, police choisie)
               │  ├─ (tabs)          (headerShown: false)
               │  ├─ bienvenue       (headerShown: false)
               │  ├─ reglages, succes, finitions, importer (titre d'en-tête)
               │  └─ temps, page     (presentation: 'formSheet', hauteur du contenu)
               └─ LockedSession      (la séance par-dessus l'écran verrouillé)
```

Le même fichier exporte `ErrorBoundary` : il attrape aussi une base illisible, car `useQuery` et `TimerProvider` relancent leurs erreurs de lecture pendant le rendu. Il est hors de tout contexte : `sendReport` et `saveError` n'en utilisent aucun. `recordCrashes()`, appelé au chargement de ce fichier, garde l'erreur JavaScript qui ferme l'app.

Les onglets ([src/app/(tabs)/_layout.tsx](<../../src/app/(tabs)/_layout.tsx>)) utilisent `Tabs` de `expo-router/js-tabs` avec une barre maison : `FinishPressed` y attend « Terminer » de la notification ; `tabBar` rend `TimerBar` puis `TabBar` dans un bloc posé sous les écrans (pas par-dessus).

### Redirection vers la présentation

C'est `TabsLayout` qui la fait, pas `_layout.tsx` racine : `useQuery(isOnboarded)` lit le réglage `onboarded` ; sans réponse il rend `null` (papier seul), sans le réglage il rend `<Redirect href="/bienvenue" />`. Pourquoi là : un `Redirect` exige un navigateur déjà monté, ce que le layout racine n'est pas encore quand il se rend ; `_layout.tsx` se contente de déclarer l'écran `bienvenue`. Et le layout des onglets peut ne pas rendre l'accueil du tout : pas d'éclair de l'accueil, et la présentation est seule dans la pile (le retour Android quitte l'app).

Conséquence : un lien profond vers un autre écran (`/livre/x`, `/nouveau`…) n'est pas un enfant de `(tabs)` et saute la présentation. Seule l'absence du réglage compte : une installation d'avant l'adoption, avec des livres, la voit une fois.

## Routes

| Route | Fichier | Paramètres | Ouverte par |
|---|---|---|---|
| `/` | `(tabs)/index.tsx` | – | lancement, `leave()` sans historique |
| `/bibliotheque` | `(tabs)/bibliotheque.tsx` | – | onglet ; `dismissTo` après suppression d'un livre |
| `/classement` | `(tabs)/classement.tsx` | – | onglet |
| `/profil` | `(tabs)/profil.tsx` | – | onglet |
| `/bienvenue` | `bienvenue.tsx` | – | `Redirect` du layout des onglets au premier lancement ; `push` depuis « Revoir la présentation » (Réglages). Sortie : `dismissTo('/')`, puis `push('/scan')` pour « Scanner mon premier livre » ou `push('/importer')` pour « J’ai déjà une liste ailleurs » |
| `/reglages` | `reglages.tsx` | – | `navigate` depuis l'icône du Profil et « Sauvegarder » de l'accueil (`BackupReminder`) |
| `/succes` | `succes.tsx` | – | `navigate` depuis « Tout voir » (Profil) |
| `/finitions` | `finitions.tsx` | – | `navigate` depuis « Personnaliser » (Profil) |
| `/importer` | `importer.tsx` | – | `navigate` depuis « Importer depuis une autre app » (Réglages) ; `push` après la présentation. Sortie : `dismissTo('/bibliotheque')` |
| `/scan` | `scan.tsx` | – | `push` depuis Accueil vide et Bibliothèque |
| `/nouveau` | `nouveau.tsx` | `isbn?` (normalisé), `photo?` (nom de brouillon `draft.<ms>.jpg`) | `replace` depuis `/scan` ; `dismissTo` depuis `/couverture` |
| `/livre/[id]` | `livre/[id].tsx` | `id` (ISBN-13 ou `local-…`) | `push` (`openBook`) ; `replace` après scan ou ajout |
| `/modifier` | `modifier.tsx` | `id` | `navigate` depuis l'en-tête de la fiche |
| `/couverture` | `couverture.tsx` | `id?` (livre enregistré), `isbn?`, `titre?` | `push` depuis `/nouveau` (sans `id`) ou `CoverActions` (avec `id`) |
| `/temps` | `temps.tsx` | `id` | `navigate` (`AddTimeButton`) |
| `/page` | `page.tsx` | `id` | `navigate` (`BookProgress`, sur la fiche) |
| `/seance` | `seance.tsx` | – (lit le minuteur en base) | `navigate` après « Terminer la lecture », ou « Terminer » de la notification (`FinishPressed`) |
| `/note` | `note.tsx` | `bookId`, `id?` (absent = nouvelle note) | `navigate` depuis `NoteList` et `NoteRow` |
| `/notes` | `notes.tsx` | `id` (le livre) | `navigate` : « Tout voir » de `NoteList` ; `FlatList` de toutes les notes, la plus récente d'abord |
| `/ranger` | `ranger.tsx` | `id`, `etape` = `general` ou `genre` | `push` quand un livre passe « terminé », ou depuis « À classer » ; `setParams({ etape: 'genre' })` entre les deux étapes |

Les paramètres arrivent de `useLocalSearchParams()` sans type : chaque écran vérifie `typeof params.x === 'string'` et valide (`normalizeIsbn`, `isDraftName`, `parseId` dans `note.tsx`). Un lien peut contenir n'importe quoi.

Choix de navigation :
- `router.navigate` plutôt que `push` quand un double tap ne doit ouvrir qu'un écran (`/temps`, `/page`, `/note`, `/notes`, `/seance`, `/modifier`, `/succes`, `/finitions`).
- `router.replace` pour ne pas revenir sur le scanner.
- `router.dismissTo` pour revenir à un écran précis de la pile (`/nouveau`, `/livre/[id]`, `/bibliotheque`).
- [`leave()`](../../src/shared/leave.ts) : `back()` si possible, sinon `replace('/')` (écran ouvert par un lien).

## Dépendances entre modules

```mermaid
graph TD
  app[app/ écrans] --> books & readings & notes & ranking & home & profile & backup & timer & genres
  app --> book3d & achievements & onboarding & whatsNew
  home --> achievements & whatsNew
  app --> report
  report --> shared
  whatsNew --> shared
  achievements --> shared
  onboarding --> shared & book3d & achievements & home & timer
  book3d --> achievements
  profile --> book3d & achievements
  home --> book3d
  backup --> achievements
  app --> import
  import --> books & genres & shared
  home --> books & notes & readings & timer
  timer --> readings & notes & books
  books --> timer
  notes --> books
  backup --> books & notes & readings & timer
  books --> genres
  books --> book3d
  profile --> books
  ranking --> books
  readings --> books
  books & readings & notes & ranking & home & profile & backup & timer & genres --> shared
  book3d --> shared
```

Points à connaître :
- `timer/timer.ts` appelle `insertReading` (pas `addReading`) car il est déjà dans une transaction.
- `backup/BackupSection.tsx` appelle `holdCovers` avant un import, puis `reloadCovers` (`books/reloadCovers.ts`) et `useTimer().reload` après. `importer.tsx` appelle aussi `reloadCovers` ; le layout racine appelle `resumeCovers` au lancement.
- `shared/ui/Cover.tsx` importe `coverUri` de `books/coverFiles.ts` : seul lien de `shared` vers un domaine.
- `shared/transaction.test.ts` utilise `books`, `readings` et `timer` pour tester la file réelle.

## Contexte global

| Contexte | Fichier | Contenu |
|---|---|---|
| base SQLite | `SQLiteProvider` (expo-sqlite) | `useSQLiteContext()` donne la connexion, typée `Db` par les fonctions de domaine |
| minuteur | [TimerProvider](../../src/timer/TimerProvider.tsx) | `useTimer()` : `timer`, `start`, `pause`, `resume`, `finish`, `discard`, `reload`, `latest`, et `finishing`, `endOpened` pour `FinishPressed` |
| finition | [FinishProvider](../../src/book3d/FinishProvider.tsx) | `useFinish()` : `finish`, `unlocked`, `choose`, `reload` |
| police | [TypefaceProvider](../../src/shared/useTypeface.tsx) | `useTypeface()` : le `Typeface` en cours ; `useTypefaceChoice()` : `dyslexic`, `toggle`, pour les Réglages |
| affichage de la progression | [ProgressModeProvider](../../src/notes/useProgressMode.tsx) | `useProgressMode()` : `mode` (`null` avant la première lecture), `toggle`, `accessibility` |

Pas d'autre état global : chaque écran relit la base à chaque focus avec `useQuery` (voir [conventions.md](conventions.md)).
