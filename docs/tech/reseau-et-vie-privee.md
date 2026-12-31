# Réseau et vie privée

Principe de la spec : aucun compte, aucun serveur à nous, aucune pub, aucun suivi. Seule la recherche d'un livre et de sa couverture utilise internet, et seul l'ISBN est envoyé.

## Toutes les requêtes sortantes

Il n'y en a pas d'autres dans `src/` : `fetch` n'est appelé que dans [request.ts](../../src/shared/request.ts), les téléchargements que dans [covers.ts](../../src/books/covers.ts), et `<Image>` ne reçoit une adresse web que dans `nouveau.tsx` et `BookStage.tsx`.

| # | Méthode | Adresse exacte | Délai | Appelé par | Envoie |
|---|---|---|---|---|---|
| 1 | GET | `https://openlibrary.org/api/books?bibkeys=ISBN:<isbn>&format=json&jscmd=data` | 10 s (défaut de `request`) | `lookupIsbn` ← `lookupBook` | l'ISBN |
| 2 | GET | `https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&recordSchema=unimarcXchange&query=<bib.isbn adj "<isbn>" encodé>` | 20 s (`BNF_TIMEOUT_MS`) | `lookupBnf` ← `searchBook` (livre ou couverture absents d'Open Library, ou livre sans nombre de pages), `bnfCover` | l'ISBN |
| 3 | HEAD | `https://covers.openlibrary.org/b/isbn/<isbn>-L.jpg?default=false` | 10 s | `findCover` (`/nouveau`) | l'ISBN |
| 4 | HEAD | `https://catalogue.bnf.fr/couverture?&appName=NE&idArk=<ark>&couverture=1` | 20 s | `findCover` | l'identifiant ARK tiré de la notice BnF de cet ISBN |
| 5 | GET (téléchargement) | adresse 3 ou 4 | aucun délai fixé dans le code | `File.downloadFileAsync` dans `ensureCover`, `reloadCovers` (après un import), `resumeCovers` (au lancement, si un import n'a pas fini) | idem 3 ou 4 |
| 6 | GET (affichage) | adresse 3, ou l'adresse trouvée par `findCover` | celui du composant `Image` | `Book3D`, `Halo` dans `/nouveau` et sur la fiche tant que la couverture n'est pas enregistrée | idem 3 ou 4 |

Détails :
- `isbn` est toujours un ISBN-13 normalisé (`normalizeIsbn`), sans tiret.
- `request` ne rejette jamais : hors ligne, statut d'erreur, réponse illisible ou délai dépassé donnent `null`, traduit en `unavailable`. Le délai couvre la requête et la lecture de la réponse (un seul `AbortController`).
- Aucun en-tête n'est ajouté, ni clé, ni identifiant, ni cookie. Le système envoie ses en-têtes par défaut ; le serveur voit l'adresse IP du téléphone, comme pour toute requête.
- Les requêtes 3 et 4 en `HEAD` vérifient seulement le `content-type` (`image/…`) : les deux sites répondent une erreur quand l'image manque (`?default=false` chez Open Library, 500 à la BnF).
- Les téléchargements (5) ne passent pas par `request` : un statut d'erreur rejette, le fichier partiel (dans le cache) est effacé, on passe à la source suivante. `failureOf` distingue 429 (`refused`), 403 (`forbidden`) et l'absence de réponse ; si les deux sources échouent, le plus grave des deux est rendu : une BnF muette ne masque pas un refus d'Open Library.
- Après un import depuis une autre app, les ISBN des livres sans couverture partent un par un, un livre toutes les 3 s ; l'aperçu le dit avant. Le fichier choisi est lu sur le téléphone et n'est envoyé nulle part.
- Aucun écran n'attend le réseau pour s'afficher : le formulaire, la fiche et le livre 3D s'affichent d'abord, les réponses complètent ensuite.

Ajouter une requête de recherche : passer par `request` avec un délai explicite, n'envoyer que l'ISBN, valider la réponse avant de la typer (`isRecord`, `typeof`), mettre à jour ce tableau et la spec.

## Ce qui ne quitte jamais le téléphone

- La base `libre.db` : livres, genres, états, lectures, notes, pages en cours, classements, minuteur, réglages.
- Les photos de couverture (`makeDraft`, `savePhoto`) : recadrées et enregistrées localement, jamais envoyées.
- La sauvegarde JSON : elle contient les photos de couverture en base64 (au plus 40 Mo), donc plus de données personnelles qu'avant ; écrite dans le cache puis donnée à la feuille de partage ou à un dossier choisi. C'est l'utilisateur qui décide où elle va.
- La sauvegarde Google d'Android ne prend rien : `android.allowBackup` vaut `false` dans [app.json](../../app.json), choix de Maxime du 22/12/2026, vérifié par `npm run check`. Sans ce réglage, Android copierait la base et les photos.
- Aucune statistique d'usage, aucun rapport de plantage automatique, aucune bibliothèque d'analyse. La dernière erreur JavaScript est gardée dans `last-error.txt`, sur le téléphone.
- « Signaler un problème » (`src/report/`) ouvre l'app d'e-mail avec un message prêt pour `support@libre.maximeder.fr` : version, système, modèle, écran, taille du texte et dernière erreur. L'utilisateur le relit et l'envoie lui-même. Ne jamais y ajouter de livres, de notes ni de lectures.

La permission caméra ([app.json](../../app.json)) sert au scan et à la photo ; micro et enregistrement audio sont désactivés (`microphonePermission: false`, `recordAudioAndroid: false`).

`POST_NOTIFICATIONS` (manifeste de `modules/reading-notification`) sert à la notification du minuteur, créée sur le téléphone, sans serveur. Le titre du livre y est visible, écran verrouillé compris (spec, section 13). Il est gardé dans les `SharedPreferences` de l'app jusqu'à la fin de la séance, et n'est pas transmis à une montre (`setLocalOnly`).

## Limites d'Open Library

- Un ISBN inconnu renvoie `{}` avec un statut 200 : `parseLookup` le traite comme `notFound`. Un corps qui n'est pas un objet donne `unavailable`.
- `authors`, `subjects` et `cover` peuvent manquer, `cover` même quand l'image existe : l'image est toujours demandée par ISBN, jamais lue dans la réponse.
- `number_of_pages` peut manquer : seul un entier de 1 à 99 999 est repris.
- Les sujets sont bruités : `guessGenre` exige un minimum de sujets concordants (spécifiques : au moins 2 et 12 % ; larges : au moins 1 et 10 %) et ne propose rien plutôt que de se tromper.
- Couvertures : refus au-delà d'environ 100 en 5 minutes (commentaire de `PAUSE_MS`). D'où une couverture toutes les 3 s après un import, et l'arrêt sur un 429 ou après trois 403 de suite.

## Limites de la BnF

- Lente : souvent 2 à 5 s, parfois plus de 10 s. Délai de 20 s.
- Réponse XML UNIMARC lue par expressions régulières ([bnf.ts](../../src/books/bnf.ts)) : titre en 200 `$a`, tome `$h`, partie `$i` ; auteurs en 700/701 (702 si rôle `070`) `$b $a`.
- Nombre de pages : zone 215 `$a`, lu par [bnfPages.ts](../../src/books/bnfPages.ts). Le dernier nombre suivi de « p. », « p » ou « pages », sans les planches (« 221 p.-[8] p. de pl. » → 221). Rien pour « non paginé », plusieurs volumes ou deux nombres à la suite (« 335-318 p. »).
- La notice est demandée, avec le seul ISBN, quand Open Library a le livre mais pas un nombre de pages valide, même si la couverture est trouvée. Titre, auteur et genre restent ceux d'Open Library.
- `notFound` seulement si le catalogue dit `numberOfRecords 0` sans `diagnostics` ; une réponse illisible ou une recherche en échec donnent `unavailable`.
- Le genre n'est jamais pris à la BnF : peu de notices ont des sujets, et celles des livres pour enfants disent « Romans ».
- La notice d'un ISBN est demandée une fois, puis partagée entre recherche, nombre de pages, couverture et téléchargement (`bnfRecord`).
- L'adresse d'image (`/couverture?…&appName=NE…`) répond 500 quand il n'y a pas d'image.

## À vérifier avant de publier sur les stores

La publication est hors périmètre v1, mais deux points sont ouverts et le code ne les règle pas :
- **Images de la BnF** : l'app télécharge et affiche les couvertures servies par `catalogue.bnf.fr/couverture`. Vérifier les conditions d'utilisation de ce service et les droits des éditeurs sur ces images avant toute publication ; au besoin, retirer la BnF comme source d'images (requêtes 4, et adresse BnF dans 5 et 6) en gardant la notice.
- **Open Library** : vérifier ses conditions d'usage de l'API et des couvertures pour une app publiée (volume, identification du client).
