# Parcours

Chaque parcours, pas à pas, avec ses fichiers. Chemins relatifs à `src/`.

## 1. Scan → recherche → nouveau livre → couverture

| Étape | Ce qui se passe | Fichiers |
|---|---|---|
| 1 | `/scan` demande la caméra une fois (`useCameraAccess`), relit la permission au retour des réglages. Refusée ou en échec : message, bouton « Autoriser la caméra » ou « Ouvrir les réglages ». « Saisir à la main » est toujours là. | `app/scan.tsx`, `shared/useCameraAccess.ts`, `shared/ui/CameraAccessButton.tsx` |
| 2 | `CameraView` ne lit que l'EAN-13. Le même code arrive plusieurs fois par seconde : `createScanHandler` ne laisse passer que le premier ISBN valide (`normalizeIsbn`). | `books/scanHandler.ts`, `books/isbn.ts` |
| 3 | `getBook(db, isbn)` : livre connu → `replace` vers `/livre/[id]` ; sinon `replace` vers `/nouveau?isbn=`. Si l'écran a été quitté entre-temps, rien. Base illisible : « Réessayer ». | `app/scan.tsx` |
| 4 | `/nouveau` lance en parallèle `lookupBook(isbn)` et `findCover(isbn)`. Le livre 3D apparaît tout de suite (entrée `scan`), couverture typographique en attendant l'image. | `app/nouveau.tsx`, `books/lookup.ts` |
| 5 | `lookupBook` : Open Library (`lookupIsbn`, 10 s) ; si `found`, fini. Sinon la BnF (`lookupBnf`, 20 s). Résultat : `found`, `notFound` (les deux ont répondu sans le livre) ou `unavailable` (une source muette pourrait l'avoir). | `books/openLibrary.ts`, `books/bnf.ts` |
| 6 | `findCover` : `HEAD` sur l'image Open Library ; si ce n'est pas une image, adresse de couverture de la notice BnF puis `HEAD` dessus. Retient la dernière adresse trouvée (`knownCover`). | `books/lookup.ts` |
| 7 | `SearchMessage` : « Recherche du livre… », « Livre introuvable… », « La recherche ne répond pas… » + « Réessayer » (relance les deux recherches). Hauteur fixe pour que le formulaire ne saute pas. | `books/SearchMessage.tsx` |
| 8 | `BookForm` part de `prefill(isbn, lookup)` ; un champ touché (même vidé) gagne sur une réponse tardive (`withEdits`). Taper un autre ISBN avant que le livre soit trouvé (`corrected`) ignore la recherche en cours. | `books/BookForm.tsx`, `books/bookValues.ts` |
| 9 | Aucune image trouvée (ou saisie à la main) : bouton « Photographier la couverture » → `/couverture` sans `id` (voir 2). | `app/nouveau.tsx` |
| 10 | « Enregistrer » (`useOnce`) : `addBook` (`INSERT OR IGNORE`, titre obligatoire, ISBN normalisé ou id local). ISBN déjà présent : `existing`, rien n'est créé. | `books/books.ts` |
| 11 | Nouveau livre : `addCover` enregistre la photo si elle existe (`savePhoto`), sinon lance sans attendre `ensureCover` avec l'adresse déjà trouvée, seulement si l'id enregistré est l'ISBN cherché. Puis `replace` vers `/livre/[id]`. | `app/nouveau.tsx`, `books/covers.ts` |
| 12 | Sur la fiche, `BookStage` appelle `ensureCover` une fois par ouverture et affiche en attendant `knownCover(isbn) ?? coverUrl(isbn)`. | `books/BookStage.tsx` |

`ensureCover(db, book, found?)` ([covers.ts](../../src/books/covers.ts)) : ne fait rien si le livre a déjà une couverture ou pas d'ISBN ; relit `cover` en base ; télécharge `found`, sinon l'image Open Library puis celle de la BnF, dans `covers/<id>-web.jpg` ; l'enregistre si `cover IS NULL`. Les appels simultanés pour un livre partagent un seul téléchargement (`inFlight`). Ne rejette jamais.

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
| 1 | « Lire » (`BookTimer`) : si un minuteur existe, alerte « Une lecture est déjà en cours » avec « Voir cette lecture ». Sinon `start(bookId)`. | `timer/BookTimer.tsx` |
| 2 | `TimerProvider` sérialise ses actions (`createQueue`), relit la base après chacune, et lit le minuteur au montage. | `timer/TimerProvider.tsx` |
| 3 | `startTimer` : `INSERT OR IGNORE … id = 1` ; si rien n'est inséré, erreur. Deux démarrages simultanés ne peuvent pas réussir tous les deux. | `timer/timer.ts` |
| 4 | Affichage : `TimerBar` au-dessus des onglets, `TimerControls` sur la fiche et dans la carte d'accueil. `Elapsed` recalcule chaque seconde et au retour au premier plan. | `timer/TimerBar.tsx`, `timer/TimerControls.tsx` |
| 5 | Pause : `elapsedMs += now - runningSince`, `runningSince = NULL`. Reprise : `runningSince = now`. Horloge reculée : `elapsed` ajoute `max(0, …)`. | `timer/timer.ts` |
| 6 | « Terminer » : pause puis `navigate('/seance')`. | `timer/TimerControls.tsx` |
| 7 | `/seance` lit le minuteur en base (pas le contexte). Durée proposée : `sessionMinutes` (arrondie, de 1 à 1440). Au-delà de 3 h : « Séance longue. Avez-vous oublié le minuteur ? ». Durée et note facultative modifiables. | `app/seance.tsx`, `timer/SessionForm.tsx` |
| 8 | « Enregistrer » : la note est validée d'abord ; puis `finishTimer` (une transaction : lire, supprimer le minuteur, `insertReading` sur le jour local de `startedAt`, livre « à lire » → « en cours ») ; puis `saveNote`. Si seule la note échoue, l'écran ne propose plus que la note. | `timer/timer.ts`, `readings/readings.ts` |

Survie : l'app tuée, le téléphone verrouillé ou redémarré, `startedAt`, `elapsedMs` et `runningSince` restent en base ; au prochain lancement `TimerProvider` relit et le temps écoulé se recalcule depuis l'horloge.

Annulation : « Annuler la lecture » (`TimerControls`, après « Annuler cette lecture ? ») ou « Ne pas enregistrer » (`SessionForm`) appellent `discard(startedAt)` → `DELETE FROM timer WHERE startedAt = ?`. Seul le minuteur que l'utilisateur voyait est supprimé, jamais un autre démarré depuis. Supprimer le livre supprime aussi le minuteur (cascade) et `BookHeaderActions` appelle `reloadTimer`.

## 4. Temps ajouté à la main

1. « Ajouter un temps » (`readings/AddTimeButton.tsx`) → `navigate('/temps', { id })`, en feuille (`formSheet`).
2. `AddTimeForm` : `DurationPicker` (15, 30, 45, 60 min ou « Autre durée », 1 à 1440), `DayPicker` (« Aujourd'hui », « Hier », « Autre jour » par calendrier, sans date future).
3. `dayOf(choice, now)` calcule le jour au moment de l'appui (`readings/timeChoice.ts`).
4. `addReading` : transaction, insertion, « à lire » → « en cours ». Puis on quitte la feuille.
5. Suppression : poubelle dans `ReadingHistory`, confirmation, verrou de 600 ms contre le double tap, `deleteReading`.

## 5. Notes et repère

1. `NoteList` (« + ») ou `BookmarkCard` → `navigate('/note', { bookId, id? })`.
2. `note.tsx` valide `id` (`parseId`) et vérifie que la note appartient au livre.
3. `NoteForm` : page, chapitre, quelques mots (`NoteInputs`) ; `noteProblem` avant d'enregistrer ; `useLeaveGuard` demande avant de perdre une saisie.
4. `saveNote` insère ou modifie (`updatedAt`) ; `deleteNote` après confirmation.
5. Repère : `getBookmark` = dernière note (plus grand `id`) avec page ou chapitre. Affiché sur la fiche (`BookmarkCard`, carte beurre « Reprendre ») et sur l'accueil (`BookCard`). `formatPlace` : « Page 142 », « Chapitre 12 », « Chapitre « La plage », page 3 ».

Fichiers : `notes/*`, `app/note.tsx`, `timer/SessionForm.tsx` (note de fin de séance).

## 6. Classement

1. Sur la fiche, choisir « Terminé » : `setStatus` (pose `finishedAt`), puis `push('/ranger', { id, etape: 'general' })` si l'état a changé.
2. `loadStep` (`app/ranger.tsx`) : étape `general` = classement général, le livre ajouté en dernier s'il n'y est pas. Étape `genre` = classement du genre, livre inséré à `suggestPosition` (juste avant le prochain livre du genre dans le classement général).
3. `RankingList` : on glisse par la poignée « ≡ » ; le lecteur d'écran a « Monter / Descendre d'une place ».
4. « Valider » : `saveRanking(db, scope, ids, now)` enregistre tout l'ordre d'un coup (une instruction, `json_each`) dans une transaction, après `checkRankable` (terminés, bon genre, pas de doublon). « Plus tard » n'écrit rien. Les deux sont ignorés pendant 400 ms après l'ouverture (double tap) et pendant un glissement.
5. Après l'étape générale, `setParams({ etape: 'genre' })` si le livre a un genre, sinon `dismissTo('/livre/[id]')`.
6. Onglet Classement : pastilles « Général » et genres (`listRankableGenres`), réordonner → `change(saveRanking)`, « Retirer » → `removeFromRanking`, section « À classer » (`listUnranked`) qui ouvre `/ranger`.
7. Invariants : changer de genre efface `genreRank` (`updateBook`) ; quitter « terminé » efface `finishedAt` et tous les rangs (`setStatus`) ; `rankedAt` revient à NULL quand le livre n'est plus dans aucun classement (`forgetUnranked`).

## 7. Accueil, Profil, statistiques

| Écran | Chargement | Contenu |
|---|---|---|
| Accueil `(tabs)/index.tsx` | `loadHome` : `hasBooks`, `listCurrentBooks`, `minutesByDate(mondayOf(today))`, `listActivity` | bibliothèque vide : « Il n'y a rien ici. C'est voulu. » + « Ajouter un livre » ; sinon carrousel des livres en cours (`CurrentBooks`), carte « Cette semaine » (`WeekChart`, lundi → dimanche), « Activité » (10 dernières actions) |
| Profil `(tabs)/profil.tsx` | `loadProfile` : `listBooks`, `minutesByDate(yearStart(today))`, `readingTotals` | « Douze mois » (`YearGrid`, 53 semaines), « En tout » (minutes, jours), « Livres terminés » (année locale, total), « Genres » (`countByGenre`, sans genre en dernier), « Mes données » (`BackupSection`) |

- Les deux écrans relisent au focus (`useQuery`) et au retour au premier plan (`useReloadOnReturn`) : le jour a pu changer.
- `listCurrentBooks` : livres « en cours », le dernier lu ou annoté d'abord, avec leur repère.
- `listActivity` : union SQL de ajouté, note, lecture, terminé, classé, triée par instant, puis par étape, `LIMIT 10`.
- Niveaux de la vue annuelle (`levelOf`) : 0, 1–14, 15–29, 30–59, 60 min et plus.

## 8. Sauvegarde : export et import

Fichiers : `backup/*`, `books/covers.ts`, `books/photos.ts`.

Export (« Exporter mes données ») :
1. `createBackup` lit notes, lectures puis livres dans une transaction (livres en dernier : un livre supprimé entre-temps n'est pas gardé sans ses lectures). Ni couvertures, ni minuteur. Format : `{ app: 'libre', version: 1, exportedAt, books: [{ …livre sans cover, readings, notes }] }`, ordre d'insertion.
2. `writeToCache` écrit `cache/exports/<ms>/libre-YYYY-MM-DD.json` (dossier unique : une app peut encore envoyer le précédent) et efface les exports de plus d'un jour.
3. `shareAsync` (JSON, UTI `public.json`). Sur Android, en plus, « Enregistrer sur le téléphone » : `Directory.pickDirectoryAsync`, `createFile`, refus si le fichier existe déjà.

Import (« Importer une sauvegarde ») :
1. Refusé si un minuteur tourne (« Terminez d'abord la lecture en cours. »), vérifié avant le choix du fichier et juste avant d'écrire.
2. `File.pickFileAsync` ; fichier de plus de 50 Mo ou illisible = texte vide = invalide.
3. `parseBackup` reconstruit chaque objet champ par champ et lève un message pour l'utilisateur : `app`, `version` (plus récente : message dédié), instants ISO exacts, état, rangs entiers > 0, jours valides, minutes 1–1440, notes non vides, `isBookId`, titre non vide, `finishedAt` ⇔ terminé, pas de rang hors « terminé », pas de `genreRank` sans genre, ids et rangs uniques.
4. Confirmation « Remplacer toutes vos données ? » avec `replaceMessage(actuel, fichier)`.
5. Pendant le remplacement : `useLeaveGuard(false, replacing)` bloque le retour, `useTabLock` bloque les onglets.
6. `restoreBackup` : une transaction ; `DELETE FROM books` (la cascade vide le reste), puis trois `INSERT … SELECT … FROM json_each(?)`. Tout ou rien. `cover` reste NULL.
7. Puis : `onImported` (relit le Profil), `reloadCovers` lancé sans attendre, `reloadTimer`, « Sauvegarde importée. ».

`reloadCovers(db)` ne rejette jamais :
1. `restorePhotos` : dans `document/photos/`, garde la photo la plus récente par id, efface les plus anciennes ; relie celles des livres du fichier ; laisse celles des autres livres pour un import futur.
2. `relinkCovers` : dans `document/covers/`, relie `<id>-web.jpg` et `<id>.jpg` aux livres du fichier (`cover IS NULL`) et efface les autres.
3. Puis télécharge les couvertures manquantes, un livre à la fois, dans l'ordre de `listBooks`, avec une pause de 3 s après chaque livre qui a interrogé le web (`saved` ou `missing`). Open Library refuse au-delà d'environ 100 couvertures en 5 minutes.
4. Arrêt discret si un site répond 403 ou 429 (`refused`), si un autre import commence (compteur `runs`) ou sur une erreur. Ouvrir un livre rattrape sa couverture.

## 9. Premier lancement

| Étape | Ce qui se passe | Fichiers |
|---|---|---|
| 1 | `TabsLayout` lit `onboarded` (`useQuery`). Sans réponse : `null` (papier). Sans le réglage : `<Redirect href="/bienvenue" />`. Un lien profond vers un autre écran saute cette étape (voir [architecture.md](architecture.md)). | `app/(tabs)/_layout.tsx` |
| 2 | `/bienvenue` : quatre pages en défilement horizontal paginé (`pages.ts`), `CarouselDots`. « Passer » (pages 1 à 3) saute à la dernière page, il ne ferme pas. | `onboarding/*`, `app/bienvenue.tsx` |
| 3 | « Scanner mon premier livre » et « Plus tard » : `setSetting('onboarded', '1')`, puis `dismissTo('/')`, puis `push('/scan')` pour le scan. Un `useRef` empêche le double appui ; il reste pris après une réussite. | `app/bienvenue.tsx` |
| 4 | Échec de l'écriture : verrou levé, alerte « La présentation n'a pas pu se fermer. », le réglage n'est pas posé. | idem |
| 5 | Le Profil : « Revoir la présentation » = `push('/bienvenue')`. Le retour ramène au Profil. | `app/(tabs)/profil.tsx` |

## 10. Succès : calculer, puis célébrer

1. L'Accueil lit `newlyUnlocked(db, now)` dans `loadHome` : `computeUnlocked` moins `celebrated`, dans l'ordre du catalogue.
2. `AchievementSheet` (`Modal` transparent) s'ouvre seulement si l'Accueil a le focus (`useIsFocused`) et que les données sont lues. Plusieurs succès d'un coup : une seule feuille. Elle n'apparaît donc jamais sur la présentation, un scan ou la fiche.
3. « Plus tard » et le retour Android : `markCelebrated(db, ids)` (union avec l'existant, ordre du catalogue ; un succès perdu puis regagné n'est pas montré deux fois). « Essayer » : `choose` la récompense du premier succès (voir 11), puis célèbre. Un échec d'écriture donne une alerte et la feuille reviendra.
4. Après un import (`BackupSection`) : `markAllCelebrated(db, now)` juste après `restoreBackup`, onglets encore verrouillés. Ce que la sauvegarde a déjà atteint n'est pas célébré ; ce qui suit l'est. Un échec est ignoré (au pire une feuille en trop).
5. Profil : `AchievementList` (« N sur 9 », condition en gris pour un verrouillé, libellés lecteur d'écran « débloqué » / « verrouillé »).
6. Une base remplie avec `celebrated` vide (mise à jour d'une installation existante) donne une seule feuille « 9 succès débloqués ».

## 11. Finitions

État : `finishEdge` et `finishRibbon` dans `settings`, + `unlocked`. Le contexte `FinishProvider` ([FinishProvider.tsx](../../src/book3d/FinishProvider.tsx)) enveloppe le `Stack` : une lecture pour tous les livres, jamais une par livre.

- Lecture (`createActions.read`) : `computeUnlocked` puis `chosenFinish`. Seule la dernière lecture est livrée (compteur `latest`), sinon une ancienne annulerait un choix qui vient d'être fait. Une erreur est avalée : les livres gardent leur finition.
- Elle se relance : au montage, au retour au premier plan (`useReloadOnReturn`), au focus de l'Accueil et du Profil (`useFocusEffect`), après un import (Profil) et après un choix (`choose`).
- **Repli** : `chosenFinish` ne rend un choix que si le succès qui l'offre est débloqué (`owned`). Sinon, ou si l'id est inconnu : papier / aucun. Le réglage reste stocké et revient avec le succès (un import qui retire le succès ne fait pas d'erreur).
- `setFinish` : choisir le défaut supprime la clé.
- `FinishPicker` (Profil) : un aperçu `Book3D` du livre en cours le plus récent (sinon un livre « Libre »), deux rangées de `Pill`. Une pastille verrouillée est `disabled`, avec un libellé « Dorée, à débloquer avec Cent heures ». Un échec d'écriture : alerte.
- `Book3D` lit le contexte, sauf si on lui passe `finish`. Le carrousel de l'Accueil (`BookCard`) n'a pas de `Book3D` : il pose `Ribbon` (sans `tucked`) et un liseré `Edge` de 5 pt si la tranche n'est pas papier.

## 12. Clé d'IA : vérifier, enregistrer, supprimer

Fichiers : `ai/AiSection.tsx`, `ai/KeyForm.tsx`, `ai/keyStore.ts`, `ai/models.ts`. Écran dans le Profil, section « Assistant IA (facultatif) ».

| Étape | Ce qui se passe |
|---|---|
| 1 | Sans clé : `KeyForm`, trois `Pill` (Anthropic par défaut, Google Gemini, OpenAI), champ masqué. `cleanKey` (12 caractères, sans espace) sinon « Cette clé semble incomplète. » |
| 2 | « Vérifier » (`useOnce`) : `listModels(provider, key)` demande la liste des modèles. C'est la vérification. Échec : message fixe (`aiMessage`), rien n'est écrit. |
| 3 | `defaultModel` : Anthropic = `claude-opus-5-5`, sinon le premier `claude-opus-…`, sinon le premier ; Gemini = le premier « pro », sinon le premier ; OpenAI = le premier (liste déjà triée du plus récent). Liste vide : « Réponse illisible. » |
| 4 | `saveKey` : clé dans le coffre, modèle, puis fournisseur en dernier (sans lui, `readKey` ne rend rien, même si une étape précédente a échoué). Le formulaire est vidé. |
| 5 | Ensuite : « Fournisseur, Clé •••• 1234 » (`maskKey`), « Modèle : … » (rouvre la liste gardée en mémoire, ou la redemande), « Que lire ensuite ? » (avec un modèle et 3 livres), « Supprimer la clé ». |
| 6 | Supprimer : confirmation, puis `deleteKey` : le coffre **d'abord**, puis `aiProvider` et `aiModel`. Si le coffre échoue, les réglages restent et le Profil montre encore la clé ; l'ordre inverse laisserait un formulaire vide sur une clé encore stockée. |
| 7 | `loadKey` avale une erreur du coffre : une clé illisible = pas de clé, le Profil s'affiche. |

## 13. Recommandations

`NextReadCard` (Accueil) et `AiSection` mènent à `/recommandations` si `canRecommend` : clé **et** modèle, et au moins 3 livres (`MIN_BOOKS`). L'écran n'appelle rien à l'ouverture.

1. « Me proposer des livres » → `recommend(db, proposed, { signal })` (`useOnce`).
2. `readKey` ; absente ou sans modèle : `badKey`.
3. `libraryDigest` : les **200** livres les plus récents (`addedAt DESC`), colonnes nommées une à une : `title`, `author`, `genre`, `status`, `overallRank`, minutes lues. Jamais les notes. `buildPrompt` fait une ligne par livre, `|` et sauts de ligne aplatis (`flat`) pour qu'un titre ne fabrique pas un champ ; la consigne dit que ce sont des données, pas des ordres.
4. `ask` envoie à l'un des trois fournisseurs, avec la même sortie structurée (`SUGGESTIONS_SCHEMA`) : Anthropic `output_config.format` `json_schema` ; OpenAI `text.format` `json_schema` strict ; Gemini `responseMimeType` + `responseJsonSchema`. Détails : [reseau-et-vie-privee.md](reseau-et-vie-privee.md).
5. `parseSuggestions` : jusqu'à 5 entrées valides (titre et auteur à 200 caractères, « pourquoi » à 300, coupés avec « … »). Elle écarte les livres déjà possédés **sur toute la bibliothèque** (`SELECT title, author FROM books`, pas seulement les 200 envoyés), ceux déjà proposés pendant la visite et les doublons, comparés par `normalizeText`. Un livre possédé sans auteur est écarté par son titre. Aucune entrée : `unreadable`.
6. « Ajouter à lire » : `push('/nouveau', { titre, auteur })`, saisie manuelle sans ISBN. « D'autres idées » : même appel avec `proposed` (propositions de la visite, non enregistrées).
7. **Annulation** : `AbortController` dans une `ref` ; quitter l'écran l'abandonne (`useEffect` de nettoyage), et une réponse arrivée après n'est pas affichée. Un `signal` déjà annulé n'envoie rien.
8. Erreurs : `AiError` → message fixe, bouton « Réessayer ».
