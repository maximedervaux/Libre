# Données

Tout est sur le téléphone : une base SQLite `libre.db` et deux dossiers d'images. Source : [src/shared/db.ts](../../src/shared/db.ts).

## Schéma SQLite

`PRAGMA foreign_keys = ON` est posé par `migrate`, à chaque ouverture (le réglage vaut par connexion). Le `SCHEMA` de `db.ts` est celui de la v1 ; les tableaux ci-dessous disent l'état après toutes les migrations.

### `books`

| Colonne | Type | Contraintes | Sens |
|---|---|---|---|
| `id` | TEXT | PRIMARY KEY | ISBN-13 sans tiret, ou, sans ISBN, `local-<ms base 36>-<6 car. max>` ; `local-<empreinte>-import` s'il vient d'une autre app (`importedId`, [identity.ts](../../src/import/identity.ts) : toujours le même pour un titre et un auteur, à ne jamais changer) |
| `title` | TEXT | NOT NULL | jamais vide (vérifié en JS) |
| `author` | TEXT | NOT NULL | `''` si inconnu |
| `genre` | TEXT | | NULL = sans genre |
| `status` | TEXT | NOT NULL, CHECK IN (`'toRead'`, `'reading'`, `'finished'`, `'abandoned'`) | « à lire » à l'ajout ; `'abandoned'` ajouté par la migration 2 |
| `cover` | TEXT | | nom de fichier, pas un chemin (voir « Fichiers ») ; NULL = pas de couverture |
| `addedAt` | TEXT | NOT NULL | instant ISO UTC |
| `finishedAt` | TEXT | | instant ISO UTC ; toujours NULL si le livre n'est pas terminé. NULL avec `status = 'finished'` : date inconnue (import depuis une autre app) |
| `overallRank` | INTEGER | | place dans le classement général, à partir de 1 ; trous possibles |
| `genreRank` | INTEGER | | place dans le classement de son genre |
| `rankedAt` | TEXT | | instant ISO de la première mise en classement ; NULL dès qu'il n'est plus dans aucun classement |
| `pages` | INTEGER | | nombre de pages, 1 à 99 999 (JS : `isPageCount`, `parsePages`) ; NULL = inconnu. Ajoutée par la migration 1 |
| `currentPage` | INTEGER | | page où l'on en est, 1 à 99 999 (JS : `parsePage`, [progress.ts](../../src/notes/progress.ts)) ; NULL = pas de page. Ajoutée par la migration 3 |
| `pageAt` | TEXT | | instant ISO UTC du dernier changement de `currentPage` ; NULL en même temps qu'elle. Ajoutée par la migration 3 |

`setCurrentPage(db, bookId, page, now)` est la seule à écrire la page d'un livre en place ; `null` efface les deux colonnes, un livre disparu est refusé. `parsePage` lit la saisie : `null` si vide, `undefined` si ce n'est pas une page. Un import depuis une autre app laisse les deux colonnes à NULL.

### `readings`

| Colonne | Type | Contraintes |
|---|---|---|
| `id` | INTEGER | PRIMARY KEY |
| `bookId` | TEXT | NOT NULL, REFERENCES books(id) ON DELETE CASCADE |
| `date` | TEXT | NOT NULL, jour local `YYYY-MM-DD` |
| `minutes` | INTEGER | NOT NULL, CHECK (minutes > 0) ; ≤ 1440 vérifié en JS (`parseMinutes`) |
| `createdAt` | TEXT | NOT NULL, instant ISO UTC de l'enregistrement |

Index : `readingsByDate ON readings(date)`.

### `notes`

| Colonne | Type | Contraintes |
|---|---|---|
| `id` | INTEGER | PRIMARY KEY |
| `bookId` | TEXT | NOT NULL, REFERENCES books(id) ON DELETE CASCADE |
| `text` | TEXT | NOT NULL, jamais vide (JS) |
| `page` | INTEGER | 1 à 99 999 (JS) |
| `chapter` | TEXT | texte libre |
| `createdAt`, `updatedAt` | TEXT | NOT NULL, ISO UTC |

Le texte est obligatoire, la page et le chapitre facultatifs : vérifié par `noteProblem` ([notes.ts](../../src/notes/notes.ts)), pas par SQL. Ne jamais écrire une note sans texte : `parseBackup` refuserait la sauvegarde v5 qui la contient. La migration 3 a supprimé les notes sans texte.

La progression ([progress.ts](../../src/notes/progress.ts)) est calculée, jamais stockée : `progressOf(book)` rend `{ page, pages }` d'après `currentPage`, ou `null` sans page. Les notes n'y sont pour rien. `formatProgress` (pure) donne le texte, le `ratio` de la barre (0 à 1, `null` sans total) et le texte du lecteur d'écran :
- une page au-delà du total compte comme la dernière, dans les deux modes : 500 sur 380 donne « Page 380 sur 380 » et « 100 % » ;
- le pourcentage est arrondi en dessous, en multipliant avant de diviser : `29 / 100 * 100` vaut un peu moins de 29 ;
- sans total : « Page 142 », même en mode pourcentage. `progressView` rend alors un `ratio` à `null` : pas de barre, ni de choix pages ou pourcentage.

### `timer`

| Colonne | Type | Contraintes |
|---|---|---|
| `id` | INTEGER | PRIMARY KEY, CHECK (id = 1) : une seule ligne possible |
| `bookId` | TEXT | NOT NULL, REFERENCES books(id) ON DELETE CASCADE |
| `startedAt` | TEXT | NOT NULL, ISO UTC ; sert aussi d'identifiant de la séance |
| `elapsedMs` | INTEGER | NOT NULL, temps lu avant la dernière pause |
| `runningSince` | TEXT | ISO UTC ; NULL = en pause |

### `settings`

| Colonne | Type | Contraintes |
|---|---|---|
| `key` | TEXT | PRIMARY KEY |
| `value` | TEXT | NOT NULL |

Accès par [settings.ts](../../src/shared/settings.ts) : `getSetting(db, key)` (`null` si absente) et `setSetting(db, key, value)` (upsert ; `null` supprime la clé). Les clés permises sont le type `SettingKey` :

| Clé | Valeur | Écrite par |
|---|---|---|
| `onboarded` | `'1'` ; sa seule présence compte | `completeOnboarding` ([news.ts](../../src/whatsNew/news.ts)) |
| `celebrated` | tableau JSON d'`AchievementId` déjà célébrés ; illisible ou id inconnu = rien de célébré | `markCelebrated` |
| `finishEdge` | un `EdgeId` ([catalog.ts](../../src/achievements/catalog.ts)) ; absente = papier | `setFinish` |
| `finishRibbon` | un `RibbonId` ; absente = aucun | `setFinish` |
| `progressMode` | `percent` ; absente ou autre valeur = pages (`getProgressMode`, [progress.ts](../../src/notes/progress.ts)) | `createModeStore` ([progressMode.ts](../../src/notes/progressMode.ts)) |
| `dyslexicFont` | `'1'` ; sa seule présence compte ; absente = police habituelle | `createTypefaceChoice` ([typefaceChoice.ts](../../src/shared/typefaceChoice.ts)) |
| `newsSeen` | version dont les nouveautés ont été vues, `1.2.0` ; posée aussi à la fin de la première présentation. Absente avec `onboarded` : venu de la 1.1.0 ou avant | `markNewsSeen`, `completeOnboarding` ([news.ts](../../src/whatsNew/news.ts)) |
| `notificationsAsked` | `'1'` ; sa seule présence compte. Android seulement | `askPermissionOnce` ([lockScreenSession.ts](../../src/timer/lockScreenSession.ts)) |
| `coversAfter` | téléchargement des couvertures à reprendre au lancement : id du dernier livre traité, `''` = depuis le début ; absente = rien à reprendre | `holdCovers`, `reloadCovers`, `resumeCovers` ([reloadCovers.ts](../../src/books/reloadCovers.ts)) |
| `lastBackup` | dernière sauvegarde, `{"at":ISO,"size":n}`, `n` = livres + lectures + notes à cet instant. Illisible : traitée comme « jamais ». Hors sauvegarde ; un import Libre réussi la met à jour (il compte comme une sauvegarde), un import depuis une autre app n'y touche pas | `markBackedUp`, `backupReminder` ([reminder.ts](../../src/backup/reminder.ts)) |
| `backupSnoozed` | ISO de « Plus tard » sur le rappel de sauvegarde : caché 30 jours ; daté du futur (horloge reculée) = sans effet | `snoozeReminder` |
| `lockScreenPresses` | derniers appuis de la notification appliqués, `pause:<ms>,resume:<ms>` : rejoués, ils sont ignorés | `applyLockScreenActions` |

**Les réglages sont hors sauvegarde** : `createBackup` ne lit pas `settings`, `restoreBackup` ne la touche pas (les deux sont testés dans `settings.test.ts`). Autour de `restoreBackup`, `BackupSection` met à jour trois repères : `coversAfter` (`holdCovers`), `celebrated` (`markAllCelebrated`) et `lastBackup` (`markBackedUp`). Les autres sont les préférences de ce téléphone : après un import, la présentation ne revient pas et une finition choisie reste choisie. `finish.ts` la montre pourtant par défaut si le succès qui l'offre n'est plus débloqué ; elle reste stockée et revient avec lui.

## Migrations

`migrate(db)` ([migrations.ts](../../src/shared/migrations.ts)) tourne à chaque ouverture, via `SQLiteProvider onInit={migrate}` :

1. Lire `PRAGMA user_version`. S'il manque des étapes, et seulement alors, `PRAGMA foreign_keys = OFF`, **hors transaction** : SQLite l'ignore dedans.
2. Une seule transaction (`inTransaction`) : exécuter `SCHEMA` ([db.ts](../../src/shared/db.ts), que des `CREATE … IF NOT EXISTS`), puis les étapes manquantes de `STEPS`, puis écrire la nouvelle `user_version`. Tout ou rien, version comprise : interrompue, elle recommence à l'ouverture suivante.
3. `PRAGMA foreign_keys = ON`, dans un `finally` : remis même après une erreur.

| `user_version` | Étape |
|---|---|
| 0 | la v1, ou une base neuve : `SCHEMA` seul |
| 1 | `ALTER TABLE books ADD COLUMN pages INTEGER` |
| 2 | `books` reconstruite, pour que le CHECK de `status` accepte `'abandoned'` |
| 3 | `books` gagne `currentPage` et `pageAt`, puis les notes sans texte sont supprimées |

**La page passe des notes au livre** (étape 3), et l'étape efface des lignes : l'ordre compte.
1. Les deux colonnes sont ajoutées.
2. Chaque livre reprend la `page` et le `createdAt` de sa note de plus grand `id` qui a une page, avec ou sans texte. Sans page : NULL.
3. `lastBackup.size` baisse du nombre de notes sans texte : sinon le rappel de sauvegarde arriverait trop tard. Un réglage qui n'est pas du JSON est laissé tel quel (`json_valid`).
4. Les notes sans texte partent, y compris celles qui n'ont qu'un chapitre. Les notes écrites ne changent pas.

**Reconstruire `books` sans rien perdre** (étape 2). SQLite ne sait pas changer un CHECK. On suit sa [procédure](https://www.sqlite.org/lang_altertable.html#otheralter) : nouvelle table, copie, `DROP`, `RENAME`. Ce qui protège les données :
- Clés étrangères actives, `DROP TABLE books` effacerait toutes les lectures, les notes et le minuteur. `applySteps` relit donc `PRAGMA foreign_keys` dans la transaction et refuse d'avancer s'il ne vaut pas 0 : une autre transaction encore ouverte l'aurait fait ignorer, sans erreur.
- Les `rowid` sont copiés : ils donnent l'ordre d'ajout (`listBooks`, `createBackup`, accueil, activité).
- Les autres tables désignent `books` par son nom : leurs clés étrangères valent pour la nouvelle.
- `PRAGMA foreign_key_check` avant et après : une ligne orpheline de plus annule tout. Une orpheline déjà là ne bloque pas le lecteur dehors.
- Base à jour : les clés étrangères ne sont jamais coupées, car un écran peut déjà écrire sur la même connexion (fournisseur remonté). Pendant une vraie étape, aucun écran n'est monté : `SQLiteProvider` n'affiche rien avant la fin d'`onInit`.

**Une seule migration à la fois, pour toute l'app** (`createQueue` au niveau du module, `PRAGMA foreign_keys` compris). Si `SQLiteProvider` est remonté pendant `onInit`, expo-sqlite rouvre la **même connexion native** mais donne un nouvel objet `Db` : la file d'`inTransaction`, une par objet, ne les sépare pas. Le second `BEGIN` échouerait et son `ROLLBACK` annulerait la transaction du premier, ce qui pourrait laisser `user_version = 1` sans la colonne, pour toujours. Un échec ne bloque pas l'appel suivant (« Réessayer »).

Une base neuve passe par les mêmes étapes qu'une base mise à jour. Une base d'une version plus récente (`user_version` trop grande) est refusée avant toute écriture : « Vos données viennent d'une version plus récente de Libre. », affiché par l'`ErrorBoundary`.

Règles :
- Ajouter une table ou un index : l'ajouter à `SCHEMA` suffit.
- Ajouter ou changer une colonne : une nouvelle étape **à la fin** de `STEPS`, jamais dans `SCHEMA`. Une étape livrée ne change plus. Pas de `BEGIN` ni d'`inTransaction` dans une étape.
- `PRAGMA user_version = n` n'accepte pas de paramètre lié ; un `ROLLBACK` l'annule (testé).
- Changer une contrainte : reconstruire la table, comme l'étape 2.
- Tester avec une vraie ancienne base remplie, `openV1`, `openV12` ou `openV14` ([oldDatabases.ts](../../src/test/oldDatabases.ts), schémas figés), comparée ligne à ligne avant et après (`migrations.test.ts`).
- Penser aux requêtes qui listent les colonnes de `books` (`addBook`, `updateBook`, `createBackup`, `restoreBackup`) et au format de sauvegarde.

## Format de sauvegarde

`version: 5` ([createBackup.ts](../../src/backup/createBackup.ts)). Version 2 : la version 1, plus `pages` sur chaque livre. Version 3 : un livre terminé peut avoir `finishedAt: null`, et l'état `abandoned` existe. Version 4 : chaque livre a `photo: string | null`, la couverture prise en photo, en JPEG base64 sans préfixe `data:`. Version 5 : chaque livre a `currentPage` et `pageAt`, et toute note a un texte. `parseBackup` accepte les cinq et rend toujours le format 5, chaque fichier jugé selon sa version : `pages` vaut `null` pour un fichier v1, une valeur absente ou invalide fait refuser les autres ; un terminé sans date et un livre abandonné sont refusés en v1 et v2 ; `photo` vaut `null` pour une v1 à v3 (le champ y est ignoré), et depuis la v4 il est obligatoire : `null`, ou un texte que `isPhotoData` accepte, sinon le fichier est refusé avant toute écriture. Une version plus récente donne « Cette sauvegarde vient d'une version plus récente de Libre. », dans les anciennes apps aussi.

**Page et notes** ([parseNotes.ts](../../src/backup/parseNotes.ts), `parseNotes(value, version)`) : pour une v1 à v4, même reprise que la migration 3. La page et son instant viennent de la dernière note du tableau qui a une page, puis les notes sans texte sont écartées ; une note sans texte, ni page, ni chapitre fait refuser le fichier, et `currentPage` et `pageAt` y sont ignorés. En v5, une note sans texte est refusée, la page est lue sur le livre (1 à 99 999), et `currentPage` et `pageAt` sont nuls ensemble ou pas du tout. Les gardes communes (`check`, `parseText`, `parseTime`, `parseOptionalPage`…) sont dans [parseValues.ts](../../src/backup/parseValues.ts).

**Photos** ([backupPhotos.ts](../../src/backup/backupPhotos.ts)) : `createBackup` rend `photo: null` partout et garde sa signature. `addPhotos(db, backup, limit = MAX_PHOTOS)` lit les fichiers de `photos/` un par un (`File.base64()`), hors transaction, les plus récentes d'abord (le `<ms>` du nom), jusqu'à `limit` caractères base64 (40 000 000). Elle rend `{ backup, left }` : `left` compte les photos de trop, absentes du disque ou qui ne passent pas `isPhotoData`, sans lever. Une couverture téléchargée ou absente donne `null` sans compter. `isPhotoData` : commence par `/9j/` (signature JPEG), alphabet base64 et `=` final seulement, longueur multiple de 4 ; une expression linéaire, sans récursion, qui tient sur plusieurs Mo. `writePhotos(backup, now)` (import) écrit chaque `photo` non nulle en `photos/<id>.<now en ms>.jpg` (`write(data, { encoding: 'base64' })`), un seul horodatage par import. Chacune est écrite dans `cache/imported/`, puis déplacée une fois complète : une app tuée en route ne laisse jamais une photo coupée dans `photos/`, où elle gagnerait sur l'ancienne ; le brouillon abandonné part à l'import suivant. Une fois la photo en place, les autres photos du livre sont effacées : celle du fichier gagne même sur une photo du téléphone datée après `now` (horloge reculée). Une écriture ou un déplacement qui échoue ne laisse aucun fichier, garde l'ancienne photo et compte 1 ; rend le nombre d'échecs, ne lève jamais. Un livre à `photo: null` garde la photo du téléphone. [photoMessages.ts](../../src/backup/photoMessages.ts) : `leftOut(n)` et `notRestored(n)`, les phrases de la spec (`null` pour 0). La doublure de test `memoryFileSystem` garde le texte tel quel : ce qu'on écrit en base64 se relit tel quel avec `base64()`.

## Succès : calculés, jamais stockés

[compute.ts](../../src/achievements/compute.ts), `computeUnlocked(db, now)` : un `Set<AchievementId>` recalculé depuis les données à chaque appel (accueil au focus, `FinishProvider`). Rien n'est écrit : une sauvegarde importée rend donc ses succès, et un succès perdu (livre supprimé) se verrouille de nouveau. Seul `celebrated` (voir `settings`) retient ce qui a déjà été montré.

Une requête de comptes (`EXISTS`, `COUNT`, `SUM`, `MAX`) et une lecture de `SELECT DISTINCT date FROM readings WHERE date <= ?` (jusqu'à aujourd'hui, `toLocalDate(now)`) pour les jours d'affilée (`longestRun`, par `addDays`) et « Les Cent-Jours ».

| Succès | Règle SQL |
|---|---|
| Première page, Nouvelle étagère, Bibliothèque municipale | 1, 25 et 100 livres, quel que soit leur état |
| Cocorico | `id LIKE '9782%' OR id LIKE '97910%'` (les ids `local-…` ne comptent pas) |
| Oiseau de nuit | `strftime('%H', createdAt, 'localtime')` hors de 4 à 22 : de 23 h incluse à 4 h exclue |
| Lève-tôt, Pause déjeuner | même lecture de l'heure : 5 à 7, 12 à 13 |
| Week-end à la page | un temps un samedi et un le lendemain, au plus tard aujourd'hui |
| Pris dans l'histoire | un jour à 120 minutes ou plus, tous livres réunis |
| Le mot de la fin, Rat de bibliothèque, Bibliovore, Centenaire | 1, 10, 25 et 100 livres `finished` |
| Petit format, Pavé | un livre `finished` avec `pages < 100`, `pages >= 500` ; un nombre de pages inconnu ne compte pas |
| Sans rancune | un livre `abandoned` |
| Fidèle | 3 livres `finished` au même `author`, écrit pareil et non vide |
| Touche-à-tout | 5 `genre` différents parmi les livres `finished` |
| Abonnement annuel | 12 livres `finished` dont `finishedAt` tombe la même année, en `'localtime'` ; une date inconnue ne compte pas |
| Sept sur sept, Bonne habitude | 7 et 30 jours d'affilée |
| Les Cent-Jours | 100 jours de lecture différents |
| Jury populaire, Critique littéraire | 3 et 20 livres avec `overallRank` ou `genreRank` non NULL |
| Dans la marge, Plume, Mémorialiste | 1, 10 et 50 notes avec `trim(text) != ''` : une note sans texte ne compte pas |
| Dix heures, Cent heures, Cinq cents heures | `SUM(minutes)` à 600, 6 000 et 30 000 |

**« Oiseau de nuit » et `'localtime'`.** `createdAt` est un instant UTC. `'localtime'` le convertit avec le fuseau du système au moment de la requête : 23 h 30 à Paris compte, hiver comme été. C'est l'exception aux règles de `dates.ts`, qui calcule en JS avec le calendrier local (`toLocalDate`). Écarts à connaître :
- l'heure lue est celle de l'enregistrement (`createdAt`), pas le jour de lecture (`readings.date`, qui peut être celui d'une séance commencée la veille) ;
- si l'utilisateur change de fuseau pendant que l'app tourne, SQLite peut garder l'ancien jusqu'au relancement ;
- le calcul en JS exigerait de lire tous les `createdAt`.
Les tests fixent `TZ=Europe/Paris` (22:00Z inclus, 21:59Z non, 02:59Z oui, 03:00Z exclu). Vérifié sur Android, pas sur iOS.

## Le type `Db`

`Db` est la tranche d'`SQLiteDatabase` utilisée : `execAsync`, `withTransactionAsync`, `runAsync`, `getAllAsync<T>`, `getFirstAsync<T>`, avec des paramètres `string | number | null`. Les tests en fournissent une implémentation sur `node:sqlite` ([openTestDb.ts](../../src/test/openTestDb.ts)). N'utiliser aucune autre méthode d'expo-sqlite dans le domaine, sinon les tests ne la connaissent pas.

Les lignes sont typées par le générique (`getAllAsync<Book>`) : c'est la seule « confiance » accordée sans validation, car la base n'est écrite que par l'app. Un fichier importé, lui, est validé champ par champ (`parseBackup`).

## Dates

| Sorte | Format | Produit par | Colonnes |
|---|---|---|---|
| jour de lecture | `YYYY-MM-DD`, calendrier local du téléphone | `toLocalDate(date)` | `readings.date` |
| instant | ISO 8601 UTC, exactement `toISOString()` | `now.toISOString()` | tous les `…At`, `timer.runningSince` |

Règles ([src/shared/dates.ts](../../src/shared/dates.ts)) :
- Jamais `toISOString().slice(0, 10)` pour un jour : à 0 h 30 à Paris, cela donne la veille. Utiliser `toLocalDate`.
- Ajouter des jours avec `addDays`, qui passe par le calendrier (un jour peut durer 23 ou 25 h).
- Valider un jour avec `isValidDate` (rejette `2026-02-29`).
- Les jours se comparent comme du texte (`date > today`, `WHERE date >= ?`) ; les instants aussi, d'où l'exigence d'un format ISO exact à l'import.
- Une séance de minuteur compte pour le jour local de `startedAt`. « Aujourd'hui » et « Hier » du panneau sont calculés au moment de l'enregistrement, pas à l'ouverture.
- Une année se calcule sur le calendrier local : `new Date(finishedAt).getFullYear()` (`finishedCounts`). Un livre terminé sans date compte dans le total, dans aucune année ; il est « À classer » après ceux qui ont une date, et n'a pas de ligne « Terminé » dans l'activité.
- Un jour venu d'un fichier importé devient un instant à midi, heure locale (`parseDate`, [values.ts](../../src/import/values.ts)).
- Les minutes saisies passent par `parseMinutes` : entier de 1 à 1440, sinon `null`.

## Transactions : `inTransaction`

[src/shared/transaction.ts](../../src/shared/transaction.ts). expo-sqlite n'a qu'une connexion : deux transactions ouvertes en même temps se cassent. `inTransaction(db, task)` met chaque transaction dans une file par base (`WeakMap<Db, queue>`), une à la fois, dans l'ordre des appels ; un échec annule sa transaction et la file continue.

Utilisée par : `addReading`, `finishTimer`, `applyLockScreenActions`, `saveRanking`, `removeFromRanking`, `createBackup`, `restoreBackup`, `importBooks`.

Pièges :
- **Ne pas imbriquer** : une tâche qui appelle `inTransaction` attend sa propre fin et bloque la file pour toujours. D'où `insertReading` (sans transaction) à côté d'`addReading` (avec) : `finishTimer` appelle la première.
- **Écritures hors file** : une écriture faite sans `inTransaction` pendant qu'une transaction est ouverte y entre, et sera validée ou annulée avec elle. Les fonctions qui n'ont qu'une instruction à faire écrivent hors file (`addBook`, `updateBook`, `setStatus`, `deleteBook`, `saveNote`, `deleteReading`, les `UPDATE` de couverture). Tout ce qui fait plusieurs écritures liées passe par `inTransaction`.
- **Pas de `withExclusiveTransactionAsync`** : il ouvre une seconde connexion, sur laquelle `PRAGMA foreign_keys` n'est pas posé, donc plus de `ON DELETE CASCADE`.
- `createQueue()` (même fichier) sert aussi à `createTimerActions` pour sérialiser les actions du minuteur ; une action du minuteur peut ouvrir une transaction sans se bloquer, car les deux files sont distinctes.

## Fichiers sur le disque

Dossiers d'`expo-file-system` (`Paths.document` persiste, `Paths.cache` peut être vidé par le système). Code : [coverFiles.ts](../../src/books/coverFiles.ts), [photoDraft.ts](../../src/books/photoDraft.ts), [exportFile.ts](../../src/backup/exportFile.ts), [backupPhotos.ts](../../src/backup/backupPhotos.ts).

| Chemin | Contenu | Valeur de `books.cover` |
|---|---|---|
| `document/covers/<id>-web.jpg` | couverture téléchargée | `<id>-web.jpg` |
| `document/covers/<id>.jpg` | couverture téléchargée par une version antérieure (héritage) | `<id>.jpg` |
| `document/photos/<id>.<ms>.jpg` | couverture prise en photo, `<ms>` = `now.getTime()` | `photos/<id>.<ms>.jpg` |
| `cache/covers/<id>.jpg` | couverture en cours de téléchargement ; les abandonnées sont effacées au lancement (`clearDrafts`) | – |
| `document/last-error.txt` | dernière erreur JavaScript, avec sa date et la version ; remplacée par la suivante, absente de la sauvegarde | – |
| `cache/photos/draft.<ms>.jpg` | brouillon de photo, pas encore attaché à un livre | – |
| `cache/imported/<id>.<ms>.jpg` | photo d'une sauvegarde en cours d'écriture ; les abandonnées sont effacées à l'import suivant (`writePhotos`) | – |
| `cache/exports/<ms>/libre-YYYY-MM-DD.json` | fichier d'export à partager ; dossiers de plus d'un jour effacés à l'export suivant | – |

La base garde un **nom**, jamais un chemin absolu : le chemin du dossier de l'app change à chaque mise à jour iOS. `coverUri(name)` le résout :
- nom qui commence par `photos/` → `document/photos/<reste>` (`isPhoto`) ;
- sinon → `document/covers/<name>`.

Règles :
- Un téléchargement s'écrit dans `cache/covers/`, puis est déplacé, complet, vers `document/covers/<id>-web.jpg`, son seul nom possible. Il ne remplit `cover` que s'il est NULL (`UPDATE … WHERE cover IS NULL`). Il n'écrase jamais une photo ni un autre fichier.
- Une photo porte toujours son horodatage et vit dans `photos/`. Elle ne doit jamais s'appeler `<id>.jpg` : ce nom est celui des anciens téléchargements, que l'import relie ou efface (`relinkCovers`).
- Un nom de brouillon venu d'un paramètre de route est validé par `isDraftName` (`/^draft\.\d+\.jpg$/`).
- `removeFile` / `deleteCover` ne lèvent jamais : un fichier oublié n'est que de la place perdue.
- La suppression d'un livre efface sa ligne (cascade sur lectures, notes, minuteur) puis le fichier de sa couverture actuelle.
