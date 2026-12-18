# Libre : spec v1

> **Libre.** Vos livres. Aucun compte. Aucun abonnement. Aucun serveur.

## But

Une app mobile légère et belle pour scanner ses livres papier, les retrouver, noter son temps de lecture, prendre des notes et classer ses lectures. On ne lit pas de livres dans l'app.

L'idée graphique : le calme d'une liseuse, réveillé par des animations modernes. Un livre scanné apparaît en 3D, comme si on le tenait.

## Principes

- **Aucun compte, aucun serveur à nous, aucune pub, aucun suivi.** Les données restent sur le téléphone.
- **Gratuite**, sans fonction payante.
- **Utilisable hors ligne.** Seules la recherche d'un livre et sa couverture ont besoin d'internet. Seul l'ISBN est alors envoyé, à Open Library puis, si besoin, à la BnF.
- **Légère et fluide** : pas de fonction ni de dépendance qui ne serve pas la v1.
- **IA facultative, avec votre clé.** Sans clé, rien ne part vers une IA. Avec une clé, la liste de vos livres part chez le fournisseur choisi seulement quand vous demandez une recommandation (section 12).

## Un livre

- **Identifiant** : son ISBN-13. Un livre sans ISBN reçoit un identifiant local, invisible pour l'utilisateur.
- **Infos** : titre, auteur, couverture, genre.
- **État** : à lire, en cours ou terminé. Un livre ajouté est « à lire ».
- Titre, auteur et genre restent modifiables. L'ISBN ne l'est pas.

## Navigation

Quatre onglets, dans une barre sombre arrondie avec des icônes ; l'onglet actif porte son nom dans une pastille claire :

1. **Accueil**, ouvert au lancement.
2. **Bibliothèque**.
3. **Classement**.
4. **Profil** : les chiffres détaillés et les données. Ce n'est pas un compte : pas de connexion, tout reste sur le téléphone.

## Fonctionnalités

### 1. Accueil
- **Lecture en cours** : les livres en cours, en grand, avec le dernier repère (« Page 142 ») et ses quelques mots, un bouton « Lire » qui lance le minuteur, et « Ajouter un temps ». Plusieurs livres se parcourent en carrousel, un par vue.
- **Temps de lecture** : minutes de la semaine en très gros chiffre, et un petit graphique par jour, du lundi au dimanche.
- **Activité récente** : les dix dernières actions (livre ajouté, temps de lecture ajouté, note écrite, livre terminé, livre classé). Toucher une ligne ouvre le livre.

### 2. Bibliothèque
- Tous les livres, avec couverture, titre et auteur ; le dernier ajouté en premier.
- Recherche par titre ou auteur, sans tenir compte des accents ni des majuscules. Filtre par état.
- « Ajouter » ouvre directement le scanner.
- Supprimer un livre, après confirmation, supprime aussi ses lectures, ses notes, sa couverture et sa place dans les classements.

### 3. Ajouter un livre
- Scanner le code-barres (EAN-13 commençant par 978 ou 979).
- Récupérer titre, auteur, genre et couverture sur Open Library. Si Open Library ne connaît pas le livre, ou n'a pas sa couverture, l'app les cherche à la BnF, avec le même ISBN. La couverture est enregistrée sur le téléphone.
- Le livre apparaît en 3D. L'utilisateur vérifie, corrige et enregistre.
- Livre introuvable, hors ligne, sans réponse (après 10 secondes pour Open Library, 20 pour la BnF) ou caméra refusée : saisie manuelle (titre obligatoire ; auteur, genre et ISBN facultatifs). Un ISBN à 10 chiffres ou avec tirets est accepté. Si une source n'a pas répondu, « Réessayer » relance la recherche.
- Couverture introuvable, ou qui ne convient pas : la prendre en photo dans un cadre aux proportions d'un livre. L'app recadre l'image et l'utilise partout, en 3D comprise.
- ISBN déjà présent : ouvrir la fiche existante, ne pas créer de doublon.

### 4. Genre
- Un seul genre par livre.
- L'app en propose un, déduit des sujets d'Open Library : Roman, Science-fiction, Fantasy, Policier, Horreur, BD et manga, Jeunesse, Poésie, Théâtre, Biographie, Essai.
- Sans certitude, elle ne propose rien plutôt que de se tromper. L'utilisateur choisit alors d'un geste, ou laisse vide.
- Il peut créer un genre en tapant son nom, à l'endroit où il le choisit. Pas d'écran de gestion.

### 5. Fiche et temps de lecture
- Le livre en 3D, que l'on fait tourner au doigt.
- En haut à droite, deux icônes rondes : modifier et supprimer.
- Changer l'état du livre.
- Une action principale, « Lire », et une secondaire, « Ajouter un temps ».
  - **« Lire »** lance le minuteur : pause, reprise, terminer, ou annuler sans rien enregistrer, après confirmation.
  - **« Ajouter un temps »** ouvre un panneau : une durée (15, 30, 45, 60 min ou libre), un jour (aujourd'hui, hier ou un autre jour passé), « Enregistrer ».
- On dit « ajouter un temps », jamais « noter » : « note » est réservé aux notes écrites.
- Le minuteur continue quand le téléphone est verrouillé ou l'app fermée : on le lance, on verrouille, on lit son livre papier. Il repose sur l'heure de départ enregistrée, pas sur une tâche de fond.
- Un seul minuteur à la fois, visible depuis tous les onglets.
- À la fin, l'app montre la durée, modifiable avant d'enregistrer, pour corriger un oubli. Elle propose aussi de noter où l'on s'est arrêté. La séance compte pour le jour où elle a commencé.
- Ajouter un temps à un livre « à lire » le passe « en cours ».
- Le total et l'historique ; une entrée peut être supprimée.

### 6. Notes et repère
- Plusieurs notes par livre : ajouter, modifier, supprimer.
- Une note contient quelques mots, une page, un chapitre, ou les trois. Au moins un des trois est rempli. Le chapitre est un texte libre (« 12 » ou « La plage »).
- **Repère** : la dernière note ajoutée avec une page ou un chapitre indique où l'on en est. Elle s'affiche sur la fiche, juste sous « Lire », et sur l'accueil, pour reprendre facilement après une pause.

### 7. Classement
- Seuls les livres terminés se classent. Pas d'étoiles.
- **Quand un livre passe à « terminé »**, l'app demande où le placer :
  1. dans le classement général ;
  2. puis dans le classement de son genre, s'il en a un. La place proposée suit le classement général, et reste libre.
- On place le livre en le glissant ; les autres s'écartent et il vient se ranger entre eux.
- Chaque étape peut être passée. Un livre non classé reste proposé dans l'onglet Classement.
- L'onglet affiche le classement général et un classement par genre, tous réordonnables en glissant.
- Retirer un livre d'un classement ne le supprime pas de la bibliothèque. S'il change de genre, il quitte le classement de l'ancien. S'il n'est plus « terminé », il quitte tous les classements.

### 8. Profil
- **Vue annuelle** : une petite case par jour sur les douze derniers mois, une colonne par semaine, comme sur GitHub. Plus on a lu, plus la case est foncée, dans des nuances chaudes : 0, 1 à 14, 15 à 29, 30 à 59, 60 minutes et plus. Elle défile horizontalement et s'ouvre sur aujourd'hui. Toucher une case affiche le jour et les minutes lues.
- **Bilan** : temps de lecture total, nombre de jours de lecture, livres terminés cette année et au total.
- **Genres** : nombre de livres terminés par genre, le plus lu en premier.
- **Succès** et **finitions** du livre 3D (section 11).
- **Assistant IA** facultatif (section 12).
- **Sauvegarde** : exporter et importer ses données.
- « Revoir la présentation » rouvre l'écran d'accueil du premier lancement (section 10).

### 9. Sauvegarde
- Exporter toutes les données dans un fichier JSON via la feuille de partage du téléphone. Sur Android, on peut aussi l'enregistrer dans un dossier du téléphone.
- Importer ce fichier remplace les données actuelles, après confirmation. Un fichier invalide ne modifie rien.
- Les couvertures ne sont pas dans le fichier. Sur le même téléphone, celles déjà téléchargées et celles prises en photo sont conservées ; les autres sont téléchargées peu à peu, et ouvrir un livre rattrape celles qui manquent.

### 10. Premier lancement
Au premier lancement, quatre pages à faire glisser, avec « Passer » sur les trois premières. Le ton est léger : le contenu est sérieux, les blagues sont courtes.
1. **Bienvenue dans Libre.** « Le carnet de bord de vos livres papier. Scannez, lisez, classez. C'est tout, et c'est déjà beaucoup. »
2. **Tout reste chez vous.** « Pas de compte, pas de serveur, pas de pub. Vos livres, vos notes et vos temps de lecture vivent sur ce téléphone, et nulle part ailleurs. Pour trouver une couverture, Libre n'envoie que le code-barres du livre. » Puis, plus petit : « Une app qui ne vous espionne pas. Oui, ça existe encore. »
3. **Comment ça marche.** Trois lignes : « Scannez le code-barres : le livre apparaît en 3D. » « Lancez le minuteur quand vous lisez. » « Classez vos préférés et débloquez des succès. »
4. **Vous aimez ? C'est français.** « Libre est fait en France, avec du café et un peu trop de livres. Pensez à exporter vos données de temps en temps : c'est votre seule sauvegarde. » Boutons « Scanner mon premier livre » et « Plus tard ».

La présentation ne revient plus ensuite, sauf par « Revoir la présentation » dans le Profil.

### 11. Succès et finitions
Des succès se débloquent en utilisant l'app. Chacun offre une **finition** pour tous les livres 3D : un ruban marque-page ou une couleur de tranche. Ils se calculent à partir des données, donc une sauvegarde importée les rend.

| Succès | Condition | Phrase | Récompense |
|---|---|---|---|
| Première page | Ajouter un premier livre | « Le début d'une belle histoire. Ou d'une pile à lire démesurée. » | Ruban rouge |
| Cocorico | Ajouter un livre dont l'ISBN commence par 9782 ou 97910 | « Vous aimez ? C'est français. » | Ruban tricolore |
| Oiseau de nuit | Enregistrer un temps entre 23 h et 4 h | « Encore un chapitre et au lit. Promis. » | Ruban bleu nuit |
| Le mot de la fin | Terminer un premier livre | « Premier livre terminé. Ça se fête… avec un autre livre. » | Tranche jaspée |
| Sept sur sept | Lire sept jours d'affilée | « Sept jours de suite. Même le dimanche ! » | Tranche bleue |
| Jury populaire | Classer trois livres | « Trois livres classés. Le Goncourt n'a qu'à bien se tenir. » | Ruban sauge |
| Plume | Écrire dix notes | « Dix notes. Vous annotez plus que votre prof de français. » | Ruban or |
| Rat de bibliothèque | Terminer dix livres | « Dix livres terminés. Votre étagère fait des envieux. » | Tranche noire |
| Cent heures | Lire cent heures au total | « Cent heures de lecture. Votre canapé vous remercie. » | Tranche dorée |

- Quand un succès se débloque, une feuille le célèbre une seule fois : son nom, sa phrase, sa récompense, et les boutons « Essayer » (appliquer la finition) et « Plus tard ». Si plusieurs se débloquent ensemble, une seule feuille les montre tous. Après un import, les succès déjà atteints ne sont pas célébrés de nouveau.
- Le Profil montre les succès (« 4 sur 9 »). Un succès encore verrouillé montre sa condition, en grisé.
- **Finitions** : dans le Profil, on choisit une tranche (papier, puis celles débloquées) et un ruban (aucun, puis ceux débloqués), avec un aperçu en 3D. Le choix s'applique à tous les livres 3D. Il reste sur le téléphone et n'est pas dans la sauvegarde.

### 12. Assistant IA (facultatif)
- Dans le Profil, on choisit un fournisseur (Anthropic, Google Gemini ou OpenAI) et on colle sa propre clé API. « Vérifier » teste la clé en demandant la liste des modèles, puis on choisit le modèle. Pour Anthropic, le modèle proposé par défaut est Claude Opus 5.5 ; pour les autres, le plus récent de la liste. « Supprimer la clé » efface tout.
- La clé est rangée dans le coffre sécurisé du système (Keychain, Keystore). Elle n'est jamais dans la sauvegarde, jamais affichée en entier, jamais journalisée.
- Texte affiché sous la clé : « Votre clé reste sur ce téléphone. Les demandes sont facturées sur votre compte chez ce fournisseur. Quand vous demandez une recommandation, Libre lui envoie la liste de vos livres (les 200 plus récents) : titre, auteur, genre, statut, classement et temps de lecture. Jamais vos notes. »
- **Que lire ensuite ?** Avec une clé et au moins trois livres, l'Accueil et le Profil proposent « Que lire ensuite ? ». L'écran n'appelle l'IA que sur « Me proposer des livres ». Il montre cinq livres absents de la bibliothèque, chacun avec auteur et une phrase qui explique le choix, en français. « Ajouter à lire » ouvre l'ajout d'un livre rempli avec le titre et l'auteur. « D'autres idées » relance en excluant ce qui a déjà été proposé. Les propositions ne sont pas enregistrées.
- Erreurs en français : clé refusée, quota atteint, pas de réseau, trop long, réponse illisible, demande refusée par l'IA.

## Charte graphique

- **Base liseuse** : fond crème type papier, texte encre presque noir, police à empattements pour les titres et les textes, beaucoup d'espace. La base reste calme.
- **Une touche de peps** : quelques aplats et dégradés doux à grain (pêche, lavande, jaune beurre, sauge), sur les cartes, les chiffres et la vue annuelle. Le texte reste à l'encre. Une ou deux couleurs par écran, jamais partout.
- **La couleur vient aussi des livres** : derrière un livre en 3D, un halo dégradé à grain, tiré de sa couverture.
- **Typographie** : très gros titres et très gros chiffres, petits libellés techniques en capitales espacées. Cartes simples aux coins arrondis, sans ombre portée.
- **Livre en 3D** : couverture réelle, dos et tranche de pages créés par l'app, car seule la couverture avant est disponible. Sans couverture, une couverture typographique avec titre et auteur.
- **Mouvement** : réservé aux moments qui comptent, c'est-à-dire le scan, l'ouverture d'une fiche, le rangement dans un classement. Le reste est sobre et immédiat. Si le téléphone demande de réduire les animations, elles sont remplacées par un fondu.
- **Écrans vides** : ils assument le vide, dans l'esprit « il n'y a rien, et c'est voulu ».
- Contraste du texte d'au moins 4,5:1.
- **Logo** : fourni par Maxime. En attendant, le mot « Libre » en police de titre.

Inspirations : dossier « Libre charte » de Maxime. On en garde les gros titres et chiffres, les cartes arrondies colorées, les dégradés à grain, les boutons ronds, la barre de navigation sombre et les petits libellés techniques.

## Technique

- Expo et TypeScript, iOS et Android, un seul code.
- Développement dans Expo Go : uniquement des bibliothèques compatibles avec Expo Go. SDK 58, la version prise en charge par l'Expo Go de l'App Store (58.0.9, vérifié le 17/12/2026).
- Node 26 (LTS).
- Données dans SQLite (`expo-sqlite`), scan avec `expo-camera`, animations avec `react-native-reanimated`.
- Pas de moteur 3D : le livre est fait de faces placées en perspective. Essai concluant le 17/12/2026 dans Expo Go, sur simulateur iPhone et émulateur Android.
- Interface en français.

### Code
- **Éclaté et lisible** : un dossier par domaine (livres, lectures, notes, genres, classements, sauvegarde), un fichier par responsabilité, des noms explicites. Les écrans affichent ; la logique et le SQL vivent ailleurs. Viser moins de 150 lignes par fichier.
- **Tout est typé** : TypeScript strict, `any` et les conversions forcées interdits par le linter. Toute donnée extérieure (Open Library, fichier importé) est validée avant d'être typée.
- **Vérifié automatiquement** : types, linter et tests passent avant chaque commit.
- Tests sur la logique : ISBN, réponses Open Library, genres, base de données, minuteur, statistiques, classements, export/import.

### Performance
- Animations et gestes à 60 images par seconde, calculés hors du fil JavaScript.
- Bibliothèque fluide avec 1 000 livres : liste virtualisée, couvertures affichées en petite taille.
- Aucun écran n'attend le réseau pour s'afficher.

## Hors périmètre v1

- **IA, suite** : aide à la compréhension d'un livre. Les recommandations avec la clé de l'utilisateur sont en section 12.
- **Synchronisation automatique (plus tard)** : via Google Drive ou un serveur, à choisir. Un serveur reviendrait sur le principe « aucun compte, aucun serveur ».
- Boutons du minuteur sur l'écran verrouillé : ils demandent du code natif, incompatible avec Expo Go.
- Lecture d'EPUB ou de PDF, compte, statistiques au-delà de l'accueil et du Profil, rappels, mode sombre.
- Bouton de don dans l'app : en v1, le lien de don est sur la page de téléchargement.
- Publication sur les stores.
