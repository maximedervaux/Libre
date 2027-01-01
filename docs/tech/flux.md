# Parcours

Chaque parcours, pas à pas, avec ses fichiers. Chemins relatifs à `src/`.

## 1. Scan → recherche → nouveau livre → couverture

| Étape | Ce qui se passe | Fichiers |
|---|---|---|
| 1 | `/scan` demande la caméra une fois (`useCameraAccess`), relit la permission au retour des réglages. Refusée ou en échec : message, bouton « Autoriser la caméra » ou « Ouvrir les réglages ». « Saisir à la main » est toujours là. | `app/scan.tsx`, `shared/useCameraAccess.ts`, `shared/ui/CameraAccessButton.tsx` |
| 2 | `CameraView` ne lit que l'EAN-13. Le même code arrive plusieurs fois par seconde : `createScanHandler` ne laisse passer que le premier ISBN valide (`normalizeIsbn`). | `books/scanHandler.ts`, `books/isbn.ts` |
| 3 | `getBook(db, isbn)` : livre connu → `replace` vers `/livre/[id]` ; sinon `replace` vers `/nouveau?isbn=`. Si l'écran a été quitté entre-temps, rien. Base illisible : « Réessayer ». | `app/scan.tsx` |
| 4 | `/nouveau` appelle `searchBook(isbn)`, qui lance en parallèle `lookupBook` et `findCover`, et rend trois réponses (`book`, `cover`, `pages`), affichées chacune à son arrivée. Le livre 3D apparaît tout de suite (entrée `scan`), couverture typographique en attendant l'image. | `app/nouveau.tsx`, `books/lookup.ts` |
| 5 | `lookupBook` : Open Library (`lookupIsbn`, 10 s) ; si `found`, fini. Sinon la BnF (`lookupBnf`, 20 s). Résultat : `found`, `notFound` (les deux ont répondu sans le livre) ou `unavailable` (une source muette pourrait l'avoir). Le nombre de pages vient de la même réponse (`number_of_pages`, ou zone 215 de la BnF). Trouvé sur Open Library sans nombre de pages valide : `pages` le demande à la notice BnF, même si la couverture est trouvée ; un échec laisse le champ vide, sans message. | `books/openLibrary.ts`, `books/bnf.ts`, `books/bnfPages.ts` |
| 6 | `findCover` : `HEAD` sur l'image Open Library ; si ce n'est pas une image, adresse de couverture de la notice BnF puis `HEAD` dessus. Retient la dernière adresse trouvée (`knownCover`). | `books/lookup.ts` |
| 7 | `SearchMessage` : « Recherche du livre… », « Livre introuvable… », « La recherche ne répond pas… » + « Réessayer » (relance les deux recherches). Hauteur fixe pour que le formulaire ne saute pas. | `books/SearchMessage.tsx` |
| 8 | `BookForm` part de `prefill(isbn, lookup, bnfPages)` (pages d'Open Library, sinon de la notice BnF) ; un champ touché (même vidé) gagne sur une réponse tardive (`withEdits`). Taper un autre ISBN avant que le livre soit trouvé (`corrected`) ignore la recherche en cours. | `books/BookForm.tsx`, `books/bookValues.ts` |
| 9 | Aucune image trouvée (ou saisie à la main) : bouton « Photographier la couverture » → `/couverture` sans `id` (voir 2). | `app/nouveau.tsx` |
| 10 | « Enregistrer » (`useOnce`) : `addBook` (`INSERT OR IGNORE`, titre obligatoire, ISBN normalisé ou id local, nombre de pages vide ou de 1 à 99 999). ISBN déjà présent : `existing`, rien n'est créé. | `books/books.ts` |
| 11 | Nouveau livre : `addCover` enregistre la photo si elle existe (`savePhoto`), sinon lance sans attendre `ensureCover` avec l'adresse déjà trouvée, seulement si l'id enregistré est l'ISBN cherché. Puis `replace` vers `/livre/[id]`. | `app/nouveau.tsx`, `books/covers.ts` |
| 12 | Sur la fiche, `BookStage` appelle `ensureCover` une fois par ouverture et affiche en attendant `knownCover(isbn) ?? coverUrl(isbn)`. | `books/BookStage.tsx` |

`ensureCover(db, book, found?)` ([covers.ts](../../src/books/covers.ts)) : ne fait rien si le livre a déjà une couverture ou pas d'ISBN ; relit `cover` en base ; télécharge `found`, sinon l'image Open Library puis celle de la BnF, dans `cache/covers/<id>.jpg` ; une fois complète, la déplace vers `document/covers/<id>-web.jpg`, puis l'enregistre si `cover IS NULL`. Une app tuée en route ne laisse donc jamais un morceau d'image pour une couverture. Les appels simultanés pour un livre partagent un seul téléchargement (`inFlight`). Ne rejette jamais.

`searchBook` ne demande la notice BnF qu'une fois par recherche, même si elle échoue ; « Réessayer » est une nouvelle recherche.

Caches en mémoire ([lookup.ts](../../src/books/lookup.ts)) : la dernière notice BnF demandée (une par ISBN, oubliée si `unavailable` pour pouvoir redemander) et la dernière adresse d'image trouvée. Aucun cache HTTP maison.

## 2. Couverture en photo

| Étape | Ce qui se passe | Fichiers |
|---|---|---|
| 1 | `/couverture?id=` (livre enregistré, depuis « Modifier ») ou `/couverture?isbn=&titre=` (livre en cours d'ajout). | `app/couverture.tsx`, `books/CoverActions.tsx` |
| 2 | `CoverCamera` dessine un cadre 2:3 (`frameRect`, marge 24) et assombrit le reste. | `books/CoverCamera.tsx`, `books/coverPhoto.ts` |
| 3 | Photo → `makeDraft` : image redressée, recadrée au cadre (`cropRect`, l'aperçu remplit la vue comme `cover`), réduite à 800 px de large, JPEG 0,8, déplacée en `cache/photos/draft.<ms>.jpg`. La photo d'origine est effacée. | `books/photoDraft.ts` |
| 4 | Aperçu en 3D. « Reprendre » efface le brouillon ; quitter sans « Utiliser » aussi. | `app/couverture.tsx` |
| 5a | Avec `id` : `savePhoto` déplace le brouillon en `document/photos/<id>.<ms>.jpg`, puis remplace `cover` seulement si elle n'a pas changé depuis la lecture (boucle compare-et-échange) ; efface ensuite l'ancien fichier. Livre disparu : photo effacée. | `books/photos.ts` |
| 5b | Sans `id` : `dismissTo('/nouveau', { photo, isbn })`. Le brouillon sera enregistré avec le livre, ou effacé si on quitte `/nouveau`. | `app/nouveau.tsx` |
| 6 | Dans « Modifier », « Revenir à la couverture trouvée » (photo + ISBN) : `removePhoto` remet `cover` à NULL et efface la photo, puis `ensureCover`. | `books/CoverActions.tsx` |

## 3. Minuteur

État : la ligne unique de la table `timer` (voir [donnees.md](donnees.md)). Rien ne tourne en tâche de fond.

| Étape | Ce qui se passe | Fichiers |
|---|---|---|
| 1 | « Lire », ou « Reprendre » avec une page (`BookTimer`, `CardTimer`) : si un minuteur existe, alerte « Une lecture est déjà en cours » avec « Voir cette lecture ». Sinon `start(bookId)`. | `timer/BookTimer.tsx`, `timer/useStartReading.ts` |
| 2 | `createTimerActions` sérialise les actions (`createQueue`) : appuis de la notification d'abord, puis l'action, puis relecture de la base, puis notification. `TimerProvider` lit le minuteur au montage. | `timer/timerActions.ts`, `timer/TimerProvider.tsx` |
| 3 | `startTimer` : `INSERT OR IGNORE … id = 1` ; si rien n'est inséré, erreur. Deux démarrages simultanés ne peuvent pas réussir tous les deux. | `timer/timer.ts` |
| 4 | Affichage : `TimerBar` au-dessus des onglets, `TimerControls` sur la fiche et dans la carte d'accueil. `Elapsed` recalcule chaque seconde et au retour au premier plan. | `timer/TimerBar.tsx`, `timer/TimerControls.tsx` |
| 5 | Pause : `elapsedMs += now - runningSince`, `runningSince = NULL`. Reprise : `runningSince = now`. Horloge reculée : `elapsed` ajoute `max(0, …)`. | `timer/timer.ts` |
| 6 | « Terminer » : pause puis `navigate('/seance')`. | `timer/TimerControls.tsx` |
| 7 | `/seance` lit le minuteur en base (pas le contexte) par `latest()`, qui applique d'abord les appuis de la notification. Elle relit si la notification change le minuteur ou au retour dans l'app ; des minutes déjà tapées restent. Durée proposée : `sessionMinutes` (arrondie, de 1 à 1440). Au-delà de 3 h : « Séance longue. Avez-vous oublié le minuteur ? ». Page facultative (`PageField`), avec « Vous étiez page 142. » s'il y en a une et que le livre n'est pas terminé (`loadSession` la limite au nombre de pages) ; la touche du pavé numérique y ferme le clavier, sans enregistrer ; « Ajouter une note » déplie « Quelques mots ». | `app/seance.tsx`, `timer/session.ts`, `timer/SessionForm.tsx`, `timer/SessionMinutes.tsx`, `timer/SessionDetails.tsx` |
| 8 | « Enregistrer » : la page est validée d'abord (`parsePage`). Puis `saveSession` enchaîne : `finishTimer` (une transaction : lire, supprimer le minuteur, `insertReading` sur le jour local de `startedAt`, livre « à lire » ou « abandonné » → « en cours ») ; puis `setCurrentPage`, sauf champ vide ; puis `saveNote`, seulement s'il y a des mots, avec la page saisie. Échec après le temps : l'écran garde page et note, et le nouvel essai passe `recorded`, qui saute `finishTimer`. La note est la dernière écriture : elle n'est jamais ajoutée deux fois. | `timer/saveSession.ts`, `timer/timer.ts`, `readings/readings.ts` |

Survie : l'app tuée, le téléphone verrouillé ou redémarré, `startedAt`, `elapsedMs` et `runningSince` restent en base ; au prochain lancement `TimerProvider` relit et le temps écoulé se recalcule depuis l'horloge.

Annulation : « Annuler la lecture » (`TimerControls`, après « Annuler cette lecture ? ») ou « Ne pas enregistrer » (`SessionForm`) appellent `discard(startedAt)` → `DELETE FROM timer WHERE startedAt = ?`. Seul le minuteur que l'utilisateur voyait est supprimé, jamais un autre démarré depuis. Supprimer le livre supprime aussi le minuteur (cascade) et `BookHeaderActions` appelle `reloadTimer`.

### Notification (Android, avec le module natif)

Le module est décrit dans [architecture.md](architecture.md). Sans lui, `hasLockScreen` est faux : rien n'est écouté, demandé, lu ni écrit en plus.

| Quand | Ce qui se passe | Fichiers |
|---|---|---|
| Lancement, retour au premier plan, `onAction` | `reload()` : une action vide, qui applique donc les appuis en attente puis remet ou retire la notification. | `timer/useLockScreen.ts` |
| Avant chaque action et chaque `latest()` | `applyPresses` prend les appuis (`takePendingActions` vide la file du téléphone), les garde en mémoire et les applique. Échec : l'action est refusée, la notification n'est pas touchée, les appuis attendent la prochaine action, même après « Réessayer » de l'`ErrorBoundary`. Limite connue : si le processus meurt entre la lecture de la file et l'écriture en base (quelques millisecondes, plus si le disque est plein), l'appui est perdu ; la durée reste modifiable à la fin. | `timer/lockScreenSession.ts` |
| Application | Une seule transaction, chaque appui à son heure (`at`), dans l'ordre de la file, jamais trié. Ignorés : sans séance, antérieur à `startedAt`, déjà appliqué (réglage `lockScreenPresses`). Horloge reculée pendant la séance : la pause compte, sans rien ajouter ni enlever ; reculée avant son début : l'appui est ignoré, la pause dans l'app marche. | `timer/applyLockScreenActions.ts` |
| Après chaque action réussie | `followTimer` : `show` avec le titre et le temps relus en base, ou `hide` sans séance. Une erreur du module est ignorée. | `timer/lockScreenSession.ts` |
| « Terminer » | Si c'est le dernier appui retenu, `finishing` porte le `startedAt` de la séance. `FinishPressed`, rendu avec les onglets (donc navigateur monté et présentation finie), l'efface et va à `/seance` par `navigate`. Une reprise ou une fin de séance entre-temps l'efface aussi : la lecture continue, aucun écran ne s'ouvre. | `timer/timerActions.ts`, `timer/FinishPressed.tsx` |
| Premier « Lire » | Le minuteur démarre, puis `askPermissionOnce` demande l'autorisation, une seule fois (réglage `notificationsAsked`). Accordée : `reload()`, car Android a ignoré le premier `show`. Refusée : rien. | `timer/lockScreenSession.ts` |

### Écran verrouillé (Android 8.1 et plus, avec le module natif)

1. Tant qu'un minuteur existe, `useLocked` (dans `TimerProvider`) appelle `showOverLock(true)` : `OverLock` suit l'écran du téléphone.
2. L'écran s'éteint : `OverLock` pose un cache natif couleur papier, met l'activité par-dessus le verrouillage, puis envoie `onLockChange`. `locked` devient vrai et `LockedSession` ouvre sa `Modal` au-dessus du cache.
3. « Terminer » : pause, `unlockPhone()`, puis `/seance` si le téléphone est déverrouillé. Déverrouillé autrement (empreinte, code) : `USER_PRESENT` retire tout.
4. **Règle de sécurité : `setShowWhenLocked(true)` seulement quand le cache est posé.** Le mode « Verrouillage » du menu d'alimentation n'éteint pas l'écran : l'écran verrouillé normal s'affiche. Android garde ce réglage même après avoir tué le processus : `ReadingNotificationPackage` le remet à faux à chaque création de l'activité, avant tout affichage.
5. Une feuille ou une alerte qui s'ouvre seule doit attendre `locked === false` (`useTimer`), sinon elle passerait au-dessus.

Tout ce qui écrit la table `timer` finit par `reload()` ou passe par ces actions : `timer.ts` (par le contexte), suppression d'un livre (`BookHeaderActions`), import (`BackupSection`). Renommer le livre de la séance aussi (`modifier.tsx`).

## 4. Temps ajouté à la main

1. « Ajouter un temps » (`readings/AddTimeButton.tsx`) → `navigate('/temps', { id })`, en feuille (`formSheet`).
2. `AddTimeForm` : `DurationPicker` (15, 30, 45, 60 min ou « Autre durée », 1 à 1440), `DayPicker` (« Aujourd'hui », « Hier », « Autre jour » par calendrier, sans date future).
3. `dayOf(choice, now)` calcule le jour au moment de l'appui (`readings/timeChoice.ts`).
4. `addReading` : transaction, insertion, « à lire » ou « abandonné » → « en cours » ; « terminé » ne change pas. Puis on quitte la feuille.
5. Suppression : poubelle dans `ReadingHistory`, confirmation, verrou de 600 ms contre le double tap, `deleteReading`.

## 5. Notes et page en cours

1. Sur la fiche, sous « Temps de lecture » (ordre : actions, « Bilan », « Temps de lecture », notes), `NoteList` : sans note, seulement « Ajouter une note » (ni titre, ni « Aucune note. ») ; une ou deux, titre « Notes », `NoteRow` et le bouton ; plus de deux, les deux dernières et « Tout voir » (`SectionLink`) sur la ligne du titre, qui ouvre `/notes?id=` (toutes les notes, relues au retour). `NoteRow` et le bouton → `navigate('/note', { bookId, id? })`. Dans une ligne, le texte, puis page et chapitre en gris.
2. `note.tsx` valide `id` (`parseId`) et vérifie que la note appartient au livre.
3. `NoteForm` : quelques mots, page (facultatif), chapitre (facultatif) (`NoteInputs`) ; `noteProblem` refuse un texte vide (« Écrivez quelques mots. »), à la création comme à la modification, même avec page ou chapitre. `useLeaveGuard` demande avant de perdre une saisie.
4. `saveNote` insère ou modifie (`updatedAt`) ; `deleteNote` après confirmation.
5. La page est sur le livre (`books.currentPage`), pas dans une note : une note avec une page ne la change pas. `progressOf(book)` la donne avec le total, `null` sans page.
   - Fiche, livre non terminé : `ResumeCard` (carte beurre « Reprendre », qui lance le minuteur) tant qu'aucune séance de ce livre ne tourne, et `BookProgress` sous l'action principale, séance comprise : la barre et son texte, « Page 142 » sans total, avec « Changer » souligné au bout de la ligne, ou le bouton « Indiquer ma page » pour un livre « en cours » sans page.
   - Fiche, livre terminé : « Lire », rien d'autre.
   - Accueil (`BookCard`) : la page, puis la barre s'il y a un total.
6. Changer de page : toucher la progression ou « Indiquer ma page » → `navigate('/page', { id })`, en feuille comme `/temps`. `PageForm` : champ rempli, sélectionné, clavier ouvert, dont la touche enregistre ; vide efface la page. `setCurrentPage`, puis on quitte la feuille ; la fiche relit au retour du focus. Partir sans enregistrer ne demande rien.
7. Appui long, avec un total seulement : `toggle` passe de « Page 142 sur 380 » à « 37 % » pour toutes les progressions. `createModeStore` (`notes/progressMode.ts`, sur `createChoice` de `shared/choice.ts`) change l'écran tout de suite, puis écrit `progressMode`, une écriture à la fois dans l'ordre des appuis : le dernier choix affiché est le dernier enregistré. Écriture refusée : retour au choix enregistré, et une alerte. Le réglage est lu une fois, au montage de `ProgressModeProvider`.

Fichiers : `notes/*`, `home/cardLabel.ts`, `app/note.tsx`, `app/notes.tsx`, `app/page.tsx`, `timer/SessionDetails.tsx` (fin de séance).

## 6. Classement

1. Sur la fiche, choisir « Terminé » : `setStatus` (pose `finishedAt`), puis `push('/ranger', { id, etape: 'general' })` si l'état a changé.
2. `loadStep` (`app/ranger.tsx`) : étape `general` = classement général, le livre ajouté en dernier s'il n'y est pas. Étape `genre` = classement du genre, livre inséré à `suggestPosition` (juste avant le prochain livre du genre dans le classement général).
3. `RankingList` : on glisse par la poignée « ≡ » ; le lecteur d'écran a « Monter / Descendre d'une place ».
4. « Valider » : `saveRanking(db, scope, ids, now)` enregistre tout l'ordre d'un coup (une instruction, `json_each`) dans une transaction, après `checkRankable` (terminés, bon genre, pas de doublon). « Plus tard » n'écrit rien. Les deux sont ignorés pendant 400 ms après l'ouverture (double tap) et pendant un glissement.
5. Après l'étape générale, `setParams({ etape: 'genre' })` si le livre a un genre, sinon `dismissTo('/livre/[id]')`.
6. Onglet Classement : pastilles « Général » et genres (`listRankableGenres`), réordonner → `change(saveRanking)`, « Retirer » → `removeFromRanking`, section « À classer » (`listUnranked`, vingt livres puis « Voir plus » : `UnrankedList`) qui ouvre `/ranger`.
7. Invariants : changer de genre efface `genreRank` (`updateBook`) ; quitter « terminé » efface `finishedAt` et tous les rangs (`setStatus`) ; `rankedAt` revient à NULL quand le livre n'est plus dans aucun classement (`forgetUnranked`).

**Livre abandonné** (`abandoned`) : `setStatus` efface date de fin et rangs comme pour tout départ de « terminé », sans `/ranger` ni ligne d'activité. Lectures, notes et page restent, donc « Reprendre » aussi. Il n'apparaît ni sur l'accueil, ni dans le classement, ni dans les livres terminés (chiffres, genres, succès) ; son temps compte partout. Tout le code demande `'reading'` ou `'finished'` par leur nom : aucun ne déduit un état des deux autres.

## 7. Accueil, Profil, statistiques

| Écran | Chargement | Contenu |
|---|---|---|
| Accueil `(tabs)/index.tsx` | `loadHome` : `hasBooks`, `listCurrentBooks`, `minutesByDate(mondayOf(today))`, `listActivity`, `backupReminder` | bibliothèque vide : « Il n'y a rien ici. C'est voulu. » + « Ajouter un livre » ; sinon carrousel des livres en cours (`CurrentBooks`), carte « Cette semaine » (`WeekChart`, lundi → dimanche ; toucher un jour passé affiche ses minutes, et aujourd'hui revient quand on quitte l'écran ou que le jour change, par `key={today}`), `BackupReminder` sous « Cette semaine » si `backupReminder` rend quelque chose (voir 8), « Activité » (3 dernières actions, 10 avec « Voir plus ») |
| Profil `(tabs)/profil.tsx` | `loadProfile` : `listBooks`, `minutesByDate(yearStart(today))`, `readingTotals`, `computeUnlocked`, `listCurrentBooks` | « Douze mois » (`YearGrid`, 53 semaines), `TotalCards` : « En tout » (minutes, jours) et « Livres terminés » (année locale, total) côte à côte ou l'une sous l'autre, « Genres » (`countByGenre`, sans genre en dernier), « Succès » (aperçu, voir 10), « Finitions » (aperçu, voir 11). L'icône à droite du titre ouvre les Réglages |
| Réglages `reglages.tsx` | – | « Affichage » (police, voir 13), « Mes données » (`BackupSection`, voir 8), « À propos » (« Revoir la présentation », « Signaler un problème » = `sendReport`, version installée) |

- L'Accueil et le Profil relisent au focus (`useQuery`) et au retour au premier plan (`useReloadOnReturn`) : le jour a pu changer.
- `listCurrentBooks` : livres « en cours », le dernier lu, annoté ou changé de page (`pageAt`) d'abord, avec leur progression.
- `listActivity` : union SQL de ajouté, note, lecture, terminé, classé, triée par instant, puis par étape, `LIMIT 10`.
- Niveaux de la vue annuelle (`levelOf`) : 0, 1–14, 15–29, 30–59, 60 min et plus.

## 8. Sauvegarde : export et import

Fichiers : `backup/*`, `books/covers.ts`, `books/reloadCovers.ts`, `books/photos.ts`.

Export (« Exporter mes données ») :
1. `createBackup` lit notes, lectures puis livres dans une transaction (livres en dernier : un livre supprimé entre-temps n'est pas gardé sans ses lectures). Ni couvertures, ni minuteur. Format : `{ app: 'libre', version: 5, exportedAt, books: [{ …livre sans cover, photo: null, readings, notes }] }`, ordre d'insertion. `BackupSection.backupText` passe ensuite par `addPhotos` (photos en base64, jusqu'à 40 Mo). Après un export réussi : « Sauvegarde enregistrée. » avec `leftOut(n)` en second texte, ou `leftOut(n)` seul après un partage ; rien si `n` vaut 0. Un dossier non choisi n'affiche rien.
2. `writeToCache` écrit `cache/exports/<ms>/libre-YYYY-MM-DD.json` (dossier unique : une app peut encore envoyer le précédent) et efface les exports de plus d'un jour.
3. `shareAsync` (JSON, UTI `public.json`). Sur Android, `chooseDestination` demande d'abord où mettre le fichier ; « Téléphone » : `Directory.pickDirectoryAsync`, `createFile`, refus si le fichier existe déjà.

Rappel de sauvegarde ([reminder.ts](../../src/backup/reminder.ts), [BackupReminder.tsx](../../src/backup/BackupReminder.tsx)) :
1. `BackupSection` appelle `markBackedUp` (réglage `lastBackup`) après `shareAsync` (même refermée), après `saveToFolder` s'il rend `true` (un choix de dossier annulé ne compte pas) et après `restoreBackup`. Un échec est avalé : la sauvegarde a réussi.
2. `backupReminder(db, now)`, lu par `loadHome` : `null` si `snoozeReminder` date de moins de 30 jours (une date future ne cache rien), ou si livres + lectures + notes ont gagné moins de 20 depuis `lastBackup` (20 en tout si absent ou illisible ; une bibliothèque réduite ne déclenche rien). Sinon `{ last }`, jour local de la dernière sauvegarde.
3. « Sauvegarder » : `router.navigate('/reglages')`. « Plus tard » : `snoozeReminder` puis `reload`, dans `useOnce(true)`.

Import (« Importer une sauvegarde ») :
1. Refusé si un minuteur tourne (« Terminez d'abord la lecture en cours. »), vérifié avant le choix du fichier et juste avant d'écrire.
2. `pickBackup` (`File.pickFileAsync`, `readText`, `parseBackup`) ([importFile.ts](../../src/backup/importFile.ts), avec `confirmReplacement`) : un fichier de plus de 60 Mo (jamais lu) ou dont la lecture échoue donne « Ce fichier n’a pas pu être lu. », jamais « invalide » ; un fichier lu qui n'est pas une sauvegarde donne le message de `parseBackup`.
3. `parseBackup` reconstruit chaque objet champ par champ et lève un message pour l'utilisateur : `app`, `version` (1 à 5 ; plus récente : message dédié), nombre de pages (`null` en v1), instants ISO exacts, état, rangs entiers > 0, jours valides, minutes 1–1440, notes avec un texte (une page ou un chapitre suffit jusqu'à la v4), page en cours (reprise des notes jusqu'à la v4), `isBookId`, titre non vide, `finishedAt` seulement si terminé, et obligatoire alors en v1 et v2, pas de rang hors « terminé », pas de `genreRank` sans genre, ids et rangs uniques.
4. Confirmation « Remplacer toutes vos données ? » avec `replaceMessage(actuel, fichier)`. Rien n'est demandé si l'écran a été quitté pendant la lecture du fichier, et rien n'est remplacé s'il l'a été pendant la question (`navigation.isFocused()`, relu après la réponse) : plus rien ne bloquerait le retour.
5. Pendant le remplacement : `useLeaveGuard(false, replacing)` (`reglages.tsx`, prévenu par `onReplacing`) bloque la flèche, le geste et le bouton Android ; « Revoir la présentation » est désactivé, comme les lignes de `BackupSection`. Les onglets sont sous l'écran : hors d'atteinte.
6. `holdCovers(db)` : arrête la boucle de couvertures en cours et pose `coversAfter` à `''`. Si l'app est tuée avant l'étape 10, le lancement suivant relie quand même photos et couvertures (`resumeCovers`).
7. `restoreBackup` : une transaction ; `DELETE FROM books` (la cascade vide le reste), puis trois `INSERT … SELECT … FROM json_each(?)`. Tout ou rien. `cover` reste NULL. Les photos ne sont pas envoyées à SQLite.
8. `writePhotos(backup, new Date())`, retour encore bloqué : chaque photo du fichier est écrite dans `cache/imported/`, puis déplacée dans `document/photos/`. Un échec ne défait pas l'import : « Sauvegarde importée. » prend `notRestored(n)` en second texte.
9. `markAllCelebrated` (voir la section 10), puis `markBackedUp`, retour encore bloqué ; un échec de l'un ou de l'autre est ignoré.
10. Retour permis : `onImported` (relit la finition ; l'Accueil et le Profil relisent leurs données au focus), `reloadCovers` lancé sans attendre, `reloadTimer`, « Sauvegarde importée. ».

`reloadCovers(db)` ne rejette jamais :
1. `restorePhotos` : dans `document/photos/`, garde la photo la plus récente par id (celle du fichier, que `writePhotos` a déjà laissée seule pour son livre), efface les plus anciennes ; relie celles des livres du fichier ; laisse celles des autres livres pour un import futur.
2. `relinkCovers` : dans `document/covers/`, relie `<id>-web.jpg` et `<id>.jpg` aux livres de la base sans couverture (`cover IS NULL`, lu une fois pour tous) et efface ceux des livres absents.
3. Puis télécharge les couvertures manquantes, un livre à la fois, dans l'ordre de `listBooks`, avec une pause de 3 s après chaque livre qui a interrogé le web (toute réponse sauf `skipped` et `present`). Open Library refuse au-delà d'environ 100 couvertures en 5 minutes.
4. Arrêt discret si un site répond 429 (`refused`), si trois livres de suite restent sans réponse (`unreachable` : hors ligne) ou interdits (`forbidden` : 403, qu'Open Library donne aussi quand elle refuse tout), si un import commence (`holdCovers` ou `reloadCovers`, compteur `runs`) ou sur une erreur. Ouvrir un livre rattrape sa couverture.
5. Le réglage `coversAfter` suit le dernier livre traité et disparaît à la fin, sauf si le dernier livre est resté sans réponse. Un 403 propre à un livre ne le retient pas : le livre suivant le dépasse. S'il est encore là au lancement, `resumeCovers` (layout racine, sans rien attendre, après `clearDrafts` qui efface les téléchargements abandonnés) reprend au livre suivant : une image absente n'est pas redemandée. Une seule boucle à la fois, dans les deux cas.

## 9. Premier lancement

| Étape | Ce qui se passe | Fichiers |
|---|---|---|
| 1 | `TabsLayout` lit `onboarded` (`useQuery`). Sans réponse : `null` (papier). Sans le réglage : `<Redirect href="/bienvenue" />`. Un lien profond vers un autre écran saute cette étape (voir [architecture.md](architecture.md)). | `app/(tabs)/_layout.tsx` |
| 2 | `/bienvenue` : cinq pages plein écran en défilement horizontal paginé (`pages.ts`), une démo par page, le livre 3D pages 1 et 4 seulement (voir « La présentation » dans [ui.md](ui.md)). « Passer » (pages 1 à 4) saute à la dernière page, il ne ferme pas. | `onboarding/*`, `app/bienvenue.tsx` |
| 3 | « Scanner mon premier livre », « J’ai déjà une liste ailleurs » et « Plus tard » : `completeOnboarding` (réglage `onboarded`, et la première fois `newsSeen` : voir 12), puis `dismissTo('/')`, puis `push('/scan')` ou `push('/importer')` pour les deux premiers. Un `useRef` empêche le double appui ; il reste pris après une réussite. | `app/bienvenue.tsx` |
| 4 | Échec de l'écriture : verrou levé, alerte « La présentation n'a pas pu se fermer. », le réglage n'est pas posé. | idem |
| 5 | Les Réglages : « Revoir la présentation » = `push('/bienvenue')`. Le retour ramène aux Réglages. | `app/reglages.tsx` |

Chaque démo part quand sa page devient la plus proche (`pageAt`, à mi-chemin du glissement). Une page sortie de l'écran revient à zéro : elle rejoue au retour. Le ruban rouge et la tranche dorée de la page 4 sont passés à `Book3D` par la propriété `finish` : la présentation ne lit ni n'écrit la finition choisie.

## 10. Succès : calculer, puis célébrer

1. L'Accueil lit `newlyUnlocked(db, now)` dans `loadHome` : `computeUnlocked` moins `celebrated`, dans l'ordre du catalogue.
2. `AchievementSheet` s'ouvre seulement si l'Accueil a le focus (`useIsFocused`), que les données sont lues et qu'aucune feuille de nouveautés n'est là (`HomeSheets`, voir 12). Plusieurs succès d'un coup : une seule feuille. Elle n'apparaît donc jamais sur la présentation, un scan ou la fiche.
3. « Plus tard » et le retour Android : `markCelebrated(db, ids)` (union avec l'existant, ordre du catalogue ; un succès perdu puis regagné n'est pas montré deux fois). « Essayer » : célèbre, `choose` la récompense du premier succès (voir 11), puis ouvre `/finitions` : sans livre en cours, l'accueil ne montrerait rien. Un échec d'écriture donne une alerte et la feuille reviendra.
4. Après un import (`BackupSection`) : `markAllCelebrated(db, now)` après `restoreBackup` et `writePhotos`, retour encore bloqué. Ce que la sauvegarde a déjà atteint n'est pas célébré ; ce qui suit l'est. Un échec est ignoré (au pire une feuille en trop).
5. Profil : `AchievementPreview` montre « N sur 30 » et une barre sur une ligne, puis ce que rend `previewAchievements(unlocked)` : `shown`, les trois derniers débloqués en étiquettes avec leur seul nom, dans l'ordre du catalogue (et non du plus récent : aucune date de déblocage n'est stockée), ou `next`, le premier du catalogue, verrouillé, avec sa condition, seulement si rien n'est débloqué. « Tout voir », sur la ligne du titre, ouvre `/succes`.
   `/succes` : `AchievementList`, tous les succès ; débloqué, carte de couleur avec sa phrase, sa récompense et une coche ; verrouillé, simple contour, sa condition et sa récompense en gris et un cadenas. Chacun est un `AchievementItem` (rendu : [ui.md](ui.md) ; libellés lecteur d'écran « débloqué » / « verrouillé »). Les deux écrans relisent `computeUnlocked` au focus (`useQuery`).
6. Une base remplie avec `celebrated` vide (mise à jour d'une installation existante) donne une seule feuille « N succès débloqués ». De même quand une version ajoute des succès déjà atteints.

## 11. Finitions

État : `finishEdge` et `finishRibbon` dans `settings`, + `unlocked`. Le contexte `FinishProvider` ([FinishProvider.tsx](../../src/book3d/FinishProvider.tsx)) enveloppe le `Stack` : une lecture pour tous les livres, jamais une par livre.

- Lecture (`createActions.read`) : `computeUnlocked` puis `chosenFinish`. Seule la dernière lecture est livrée (compteur `latest`), sinon une ancienne annulerait un choix qui vient d'être fait. Une erreur est avalée : les livres gardent leur finition.
- Elle se relance : au montage, au retour au premier plan (`useReloadOnReturn`), au focus de l'Accueil, du Profil et de `/finitions` (`useFocusEffect`), après un import (Réglages) et après un choix (`choose`).
- **Repli** : `chosenFinish` ne rend un choix que si le succès qui l'offre est débloqué (`owned`). Sinon, ou si l'id est inconnu : papier / aucun. Le réglage reste stocké et revient avec le succès (un import qui retire le succès ne fait pas d'erreur).
- `setFinish` : choisir le défaut supprime la clé.
- `FinishPreview({ book, height })` : le `Book3D` du livre en cours le plus récent (sinon un livre « Libre »). Au Profil, 120 pt de haut, avec « Personnaliser » sur la ligne du titre, qui ouvre `/finitions`. Un choix fait là-bas passe par le contexte : le Profil, resté monté dessous, est déjà à jour au retour.
- `FinishPicker` (`/finitions`) : `FinishPreview` à 240 pt, puis deux rangées de `Pill`. Une pastille verrouillée est `disabled`, avec un libellé « Dorée, à débloquer avec Cent heures ». Un échec d'écriture : alerte.
- `Book3D` lit le contexte, sauf si on lui passe `finish`. Le carrousel de l'Accueil (`BookCard`) n'a pas de `Book3D` : il pose `Ribbon` (sans `tucked`) et un liseré `Edge` de 5 pt si la tranche n'est pas papier.

## 12. Nouveautés après une mise à jour

1. `loadHome` lit `unseenNews(db, APP)` ([news.ts](../../src/whatsNew/news.ts)). `APP` ([appVersion.ts](../../src/shared/appVersion.ts)) : version de `app.json` (`expo-constants`) et système. Rien si `onboarded` manque (première installation), si `newsSeen` est déjà cette version, ou si `RELEASES` n'a pas d'entrée pour elle. Une ligne avec `os` n'est montrée que sur ce système.
2. `HomeSheets` ([HomeSheets.tsx](../../src/home/HomeSheets.tsx)) tient les deux feuilles de l'accueil ; `sheetToShow` choisit : nouveautés, puis succès, jamais ensemble. Sur iOS, la seconde attend que la première soit partie (`onGone`).
3. « Compris » ou le retour Android : `markNewsSeen`. Un échec d'écriture est ignoré : la feuille reviendra au lancement suivant.
4. Fin de la première présentation : `completeOnboarding` pose `newsSeen` avant `onboarded`. « Revoir la présentation » n'y touche pas.

**À chaque version** : changer `version` et `versionCode` dans `app.json` (et `version` dans `package.json`), puis écrire ses quatre ou cinq lignes dans `RELEASES`, ou rien s'il n'y a rien à dire. Adapter la condition de [apres.yaml](../../.maestro/mise-a-jour/apres.yaml).

## 13. Changer de police

`Checkbox` des Réglages → `toggle` de `useTypefaceChoice` → `createTypefaceChoice` : la police est chargée d'abord, puis tout l'écran change, puis `dyslexicFont` est écrit (`createChoice`, comme la progression). Police illisible ou écriture refusée : retour à l'état d'avant, et une alerte. Plusieurs appuis pendant le chargement : le dernier décide. Voir [ui.md](ui.md) pour le dessin.

## 14. Importer depuis une autre app

Écran `/importer` ([importer.tsx](../../src/app/importer.tsx)), logique dans `import/*`. Trois étapes : choisir, vérifier, terminé.

1. `SourceSteps` : Babelio, Goodreads ou StoryGraph, et comment obtenir le fichier. Du texte seulement : l'app n'ouvre aucun site. Le choix n'influe pas sur la lecture.
2. `File.pickFileAsync()` sans type (Android donne souvent un autre type aux CSV), 20 Mo au plus, lu en octets. Sur Android, une taille inconnue vaut 0 : le fichier est alors lu en entier. Si l'écran a été quitté pendant la lecture, rien ne s'affiche.
3. `readImportFile` ne lève jamais et rend les livres ou un `FileProblem` (titre et conseil de l'alerte) : `.zip` ou classeur (« PK »), fichier binaire (octet nul dans les 8 premiers Ko, refusé sans le décoder), sauvegarde Libre, fichier inconnu, aucun livre. Sinon `decodeText`, `parseCsv`, puis la source dont toutes les `columns` sont dans l'en-tête. Une ligne sans titre est comptée illisible.
4. `gatherBooks` : un livre par id. Une ligne sans ISBN rejoint le premier livre du même titre et du même auteur (`bookKey`, sans ordre des mots de l'auteur). L'état le plus avancé (à lire, abandonné, en cours, terminé) et la dernière date de fin l'emportent.
5. `newBooks` retire ceux qui sont déjà là : même id, ou même titre et auteur si l'un des deux n'a pas d'ISBN. `summarize` écrit l'aperçu, dont le titre est annoncé au lecteur d'écran.
6. `importBooks` : une transaction, qui refait `newBooks`, puis un `INSERT` pour les livres et un pour les notes, datées de la fin de lecture ou de l'ajout. Aucun livre présent n'est modifié, aucun minuteur touché. `useLeaveGuard` bloque le retour pendant l'écriture.
7. Puis `markAllCelebrated`, l'écran de fin, et `reloadCovers` sans attendre. `relinkCovers` efface les fichiers des livres absents de la base : les livres d'avant y sont encore, leurs couvertures et photos restent (testé).

| État dans le fichier | Dans Libre |
|---|---|
| `Lu`, `read` | terminé |
| `En cours`, `currently-reading`, `paused` | en cours |
| `Abandonné`, `did-not-finish`, et sur Goodreads une étagère exclusive `abandoned`, `dnf`, `did-not-finish`, `gave-up`… (liste dans `sources.ts`) | abandonné |
| tout le reste : `À lire`, `Pense-bête`, autre étagère personnelle | à lire |

Ajouter une source : une entrée dans `SOURCES` et dans `GUIDES`, un court fichier inventé dans `src/test/import/`, jamais l'export de quelqu'un.

## 15. Bilan d'un livre terminé

1. `recapOf(readings, finishedAt)` ([recap.ts](../../src/readings/recap.ts)) : `null` sans lecture ; sinon total, séances, moyenne arrondie, période (première séance → jour local de `finishedAt`, ou dernière séance si elle vient après ; sans `finishedAt`, la dernière séance) et minutes par jour. Rien de stocké : calculé depuis `listReadings`, déjà lu par la fiche.
2. Fiche (`app/livre/[id].tsx`) : choisir « Terminé » quand l'état change met `recapStep` à `ranking` avant `push('/ranger')`. La fiche perd le focus : `back`. La `RecapSheet` s'ouvre au retour, fiche au focus, hors écran verrouillé, si le livre est toujours terminé et a un bilan. « Compris » ou le retour Android : `none`. Rien n'est retenu : chaque passage à « Terminé » la remontre ; l'app fermée sur le classement, elle ne vient pas.
3. Sur la fiche d'un livre terminé avec un bilan, la section « Bilan » (`BookRecap`) au-dessus de l'historique : séances et moyenne (`sessionsLabel`, sans moyenne pour une séance), période (`periodLabel`), et `YearGrid` sur les minutes du livre, `today` = fin de la période.
4. Import (sauvegarde ou autre app) : pas de passage par la fiche, donc pas de feuille. Les succès débloqués en même temps se fêtent comme toujours, sur l'accueil (voir 10).
