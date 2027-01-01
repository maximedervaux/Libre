# Libre : spec v1

> **Libre.** Vos livres. Aucun compte. Aucun abonnement. Aucun serveur.

## But

Une app mobile légère et belle pour scanner ses livres papier, les retrouver, noter son temps de lecture, prendre des notes et classer ses lectures. On ne lit pas de livres dans l'app.

L'idée graphique : le calme d'une liseuse, réveillé par des animations modernes. Un livre scanné apparaît en 3D, comme si on le tenait.

## Principes

- **Aucun compte, aucun serveur à nous, aucune pub, aucun suivi.** Les données restent sur le téléphone.
- **Gratuite**, sans fonction payante.
- **Utilisable hors ligne.** Seules la recherche d'un livre et sa couverture ont besoin d'internet. Seul l'ISBN est alors envoyé, à Open Library puis, si besoin, à la BnF. Un import depuis une autre app (section 17) envoie de même, un par un, les ISBN des livres sans couverture.
- **Légère et fluide** : pas de fonction ni de dépendance qui ne serve pas la v1.

## Un livre

- **Identifiant** : son ISBN-13. Un livre sans ISBN reçoit un identifiant local, invisible pour l'utilisateur.
- **Infos** : titre, auteur, couverture, genre.
- **État** : à lire, en cours, terminé ou abandonné. Un livre ajouté est « à lire ».
- Titre, auteur et genre restent modifiables. L'ISBN ne l'est pas.

## Navigation

Quatre onglets, dans une barre sombre arrondie avec des icônes ; l'onglet actif porte son nom dans une pastille claire :

1. **Accueil**, ouvert au lancement.
2. **Bibliothèque**.
3. **Classement**.
4. **Profil** : les chiffres détaillés, les succès et les finitions. Ce n'est pas un compte : pas de connexion, tout reste sur le téléphone.

## Fonctionnalités

### 1. Accueil
- **Lecture en cours** : les livres en cours, en grand, avec la page où l'on en est (« Page 142 »), un bouton « Lire » (« Reprendre » s'il y a une page) qui lance le minuteur, et « Ajouter un temps ». Plusieurs livres se parcourent en carrousel, un par vue.
- **Temps de lecture** : minutes de la semaine en très gros chiffre, et un petit graphique par jour, du lundi au dimanche. Sous le graphique, une ligne dit combien on a lu le jour choisi : « Aujourd’hui : 25 min ». Aujourd'hui est choisi d'office ; toucher un autre jour le choisit (« lundi 21 décembre : 40 min »), un jour sans lecture compris. Les jours à venir ne se touchent pas. Revenir sur l'accueil choisit de nouveau aujourd'hui.
- **Activité récente** : les trois dernières actions (livre ajouté, temps de lecture ajouté, note écrite, livre terminé, livre classé). « Voir plus » montre les dix dernières, « Voir moins » revient à trois. Toucher une ligne ouvre le livre.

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
- Changer l'état du livre : « À lire », « En cours », « Terminé », « Abandonné », en toutes lettres et sur une seule ligne (section 23).
- **Abandonné** : un livre commencé et laissé là, sans jugement. Il garde ses lectures, ses notes et sa page, et son temps compte dans les totaux. Il n'est ni « en cours » sur l'accueil, ni compté comme terminé, ni classé. L'app ne demande rien et ne fête rien.
- Une action principale, « Lire », et une secondaire, « Ajouter un temps ».
  - Avec une page enregistrée, « Lire » devient une carte **« Reprendre »** : elle montre la page, et la toucher lance le minuteur. Pour un livre terminé, « Lire » reste, et la page n'est pas montrée.
  - **« Lire »** lance le minuteur : pause, reprise, terminer, ou annuler sans rien enregistrer, après confirmation.
  - **« Ajouter un temps »** ouvre un panneau : une durée (15, 30, 45, 60 min ou libre), un jour (aujourd'hui, hier ou un autre jour passé), « Enregistrer ».
- On dit « ajouter un temps », jamais « noter » : « note » est réservé aux notes écrites.
- Le minuteur continue quand le téléphone est verrouillé ou l'app fermée : on le lance, on verrouille, on lit son livre papier. Il repose sur l'heure de départ enregistrée, pas sur une tâche de fond.
- Un seul minuteur à la fois, visible depuis tous les onglets.
- À la fin, l'app montre la durée, modifiable avant d'enregistrer, pour corriger un oubli. Elle demande aussi la page où l'on s'est arrêté, et propose d'ajouter une note ; les deux sont facultatifs (section 24). La séance compte pour le jour où elle a commencé.
- Ajouter un temps à un livre « à lire » ou « abandonné » le passe « en cours ».
- Le total et l'historique ; une entrée peut être supprimée.

### 6. Notes
- Plusieurs notes par livre : ajouter, modifier, supprimer. Une note est un bonus : on peut suivre un livre sans jamais en écrire.
- Une note contient quelques mots, obligatoires, et si l'on veut une page et un chapitre. Le chapitre est un texte libre (« 12 » ou « La plage »).
- La page d'une note dit de quoi elle parle. Elle ne change pas la progression : on peut annoter la page 50 en étant à la 200.
- Sur la fiche, sous les temps de lecture : les deux dernières notes, et « Tout voir » s'il y en a plus. Sans note, seulement un bouton « Ajouter une note ».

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
- **Succès** et **finitions** du livre 3D, en aperçu ; chacun ouvre son propre écran (section 11).
- **Réglages** : une icône ronde en haut à droite ouvre leur écran (section 25). Le Profil ne montre que la vie de lecteur.

### 9. Sauvegarde
- Exporter toutes les données dans un fichier JSON, avec un seul bouton, « Exporter mes données ». Sur iPhone, il ouvre la feuille de partage. Sur Android, l'app demande d'abord où mettre le fichier : dans un dossier du téléphone, ou dans une autre app.
- Importer ce fichier remplace les données actuelles, après confirmation. Un fichier invalide ne modifie rien.
- Les couvertures prises en photo sont dans le fichier (section 21). Les couvertures téléchargées n'y sont pas : sur le même téléphone, elles sont conservées ; ailleurs, elles sont téléchargées de nouveau peu à peu, et ouvrir un livre rattrape celles qui manquent.

### 10. Premier lancement
Au premier lancement, cinq pages à faire glisser, avec « Passer » sur les quatre premières. C'est la première impression : elle doit donner envie d'aller plus loin.
- **Plein écran** : chaque page prend tout l'écran dans sa couleur (pêche, lavande, jaune beurre, sauge, puis pêche), avec un titre en très gros et une seule ligne dessous.
- **Le livre 3D, deux fois seulement** : il ouvre la présentation (page 1) et revient page 4 pour recevoir ses finitions. Rare, il garde son effet. Les autres pages ont chacune leur propre scène, à plat, dans la même charte : un seul geste fort par page.
- **Animé** : chaque page joue sa démo quand elle arrive à l'écran, et la rejoue si l'on y revient. Si le téléphone demande de réduire les animations, chaque page montre directement son état final, en fondu.

| Page | Titre | Ligne | Démo |
|---|---|---|---|
| 1 | **Libre.** | « Le carnet de bord de vos livres papier. » | Le livre arrive en tournant, puis s'ouvre. |
| 2 | **Scannez.** | « Un code-barres, et le livre apparaît. » | Un cadre de scan passe sur un code-barres ; la fiche du livre en sort, à plat : couverture, titre, auteur. |
| 3 | **Lisez.** | « Lancez le minuteur, posez le téléphone. » | Le minuteur défile en très grand ; dessous, les barres de la semaine montent. |
| 4 | **Classez. Débloquez.** | « Vos préférés en haut, des finitions pour vos livres. » | Un succès se débloque ; le livre 3D reçoit un ruban rouge, puis une tranche dorée. |
| 5 | **Tout reste chez vous.** | « Pas de compte, pas de serveur, pas de pub. Seul le code-barres sort du téléphone. » | Des dos de livres colorés viennent se ranger un à un sur une étagère. |

Sur la page 5, plus petit : « Exportez vos données de temps en temps : c'est votre seule sauvegarde. » Puis les boutons « Scanner mon premier livre », « J'ai déjà une liste ailleurs » (section 17) et « Plus tard ».

La présentation ne revient plus ensuite, sauf par « Revoir la présentation » dans les Réglages.

### 11. Succès et finitions
Des succès se débloquent en utilisant l'app. Chacun offre une **finition** pour tous les livres 3D : un ruban marque-page ou une tranche. Ils se calculent à partir des données, donc une sauvegarde importée les rend.

| Succès | Condition | Phrase | Récompense |
|---|---|---|---|
| Première page | Ajouter un premier livre | « Le début d'une belle histoire. Ou d'une pile à lire démesurée. » | Ruban rouge |
| Dans la marge | Écrire une première note | « Une note dans la marge, sans abîmer la page. » | Ruban cahier |
| Cocorico | Ajouter un livre dont l'ISBN commence par 9782 ou 97910 | « Vous aimez ? C'est français. » | Ruban tricolore |
| Pause déjeuner | Enregistrer un temps entre 12 h et 14 h | « Un sandwich, un chapitre. L'ordre est libre. » | Tranche vichy |
| Lève-tôt | Enregistrer un temps entre 5 h et 8 h | « Le café refroidit, l'histoire avance. » | Tranche aurore |
| Oiseau de nuit | Enregistrer un temps entre 23 h et 4 h | « Encore un chapitre et au lit. Promis. » | Ruban bleu nuit |
| Week-end à la page | Lire un samedi et le dimanche qui suit | « Deux jours de repos, deux jours de lecture. » | Ruban marinière |
| Pris dans l'histoire | Lire deux heures dans la même journée | « Deux heures en un jour. Le dîner peut attendre. » | Ruban braise |
| Le mot de la fin | Terminer un premier livre | « Premier livre terminé. Ça se fête… avec un autre livre. » | Tranche jaspée |
| Petit format | Terminer un livre de moins de 100 pages | « Court, mais terminé. Ça compte. » | Ruban menthe |
| Sans rancune | Abandonner un livre | « La vie est trop courte pour un livre qui ennuie. » | Tranche brume |
| Sept sur sept | Lire sept jours d'affilée | « Sept jours de suite. Même le dimanche ! » | Tranche bleue |
| Jury populaire | Classer trois livres | « Trois livres classés. Le Goncourt n'a qu'à bien se tenir. » | Ruban sauge |
| Dix heures | Lire dix heures au total | « Dix heures de lecture, et pas une seule notification. » | Ruban cuivre |
| Pavé | Terminer un livre de 500 pages ou plus | « Il peut aussi caler une porte. » | Tranche brique |
| Plume | Écrire dix notes | « Dix notes. Vous annotez plus que votre prof de français. » | Ruban or |
| Fidèle | Terminer trois livres du même auteur | « Trois livres du même auteur. Vous pourriez presque lui écrire. » | Ruban rose |
| Nouvelle étagère | Ajouter vingt-cinq livres | « Vingt-cinq livres. Il va falloir pousser les bibelots. » | Tranche bois |
| Touche-à-tout | Terminer des livres de cinq genres différents | « Cinq genres. Votre libraire ne sait plus quoi vous conseiller. » | Tranche arc-en-ciel |
| Rat de bibliothèque | Terminer dix livres | « Dix livres terminés. Votre étagère fait des envieux. » | Tranche noire |
| Abonnement annuel | Terminer douze livres dans la même année | « Douze livres en un an. Sans engagement. » | Ruban quatre saisons |
| Bonne habitude | Lire trente jours d'affilée | « Trente jours de suite. Ce n'est plus un hasard. » | Tranche forêt |
| Critique littéraire | Classer vingt livres | « Vingt livres classés. Les étoiles, c'est pour les hôtels. » | Ruban académie |
| Mémorialiste | Écrire cinquante notes | « Cinquante notes. Il ne manque plus que l'éditeur. » | Tranche violette |
| Bibliovore | Terminer vingt-cinq livres | « Vingt-cinq livres terminés. À dévorer sans modération. » | Ruban corgi |
| Cent heures | Lire cent heures au total | « Cent heures de lecture. Votre canapé vous remercie. » | Tranche dorée |
| Les Cent-Jours | Lire cent jours en tout | « Cent jours de lecture. Napoléon, lui, s'est arrêté là. » | Ruban impérial |
| Bibliothèque municipale | Ajouter cent livres | « Cent livres. Pensez à vérifier le plancher. » | Tranche étoilée |
| Cinq cents heures | Lire cinq cents heures au total | « Cinq cents heures. Votre canapé a pris votre forme. » | Tranche argentée |
| Centenaire | Terminer cent livres | « Cent livres terminés. Une rue devrait porter votre nom. » | Tranche opale |

- Quand un succès se débloque, une feuille le célèbre une seule fois : son nom, sa phrase, sa récompense, et les boutons « Essayer » (appliquer la finition et ouvrir l'écran Finitions, pour la voir sur le livre) et « Plus tard ». Si plusieurs se débloquent ensemble, une seule feuille les montre tous. Après un import, les succès déjà atteints ne sont pas célébrés de nouveau.
- **Dans le Profil, un aperçu** : « 4 sur 30 » et une barre de progression sur la même ligne, puis les noms des trois derniers succès débloqués dans l'ordre du tableau, en petites étiquettes côte à côte : peu de hauteur, le reste est dans l'écran Succès. Sans succès débloqué, le premier à débloquer avec sa condition, en grisé. « Tout voir » ouvre l'écran **Succès**.
- **Écran Succès** : la liste complète. Un succès débloqué montre sa phrase et sa récompense ; un succès verrouillé, sa condition et la récompense à gagner, en grisé.
- **On les distingue d'un coup d'œil**, sans se fier à la seule couleur : un succès débloqué est une carte de couleur, peu haute, texte à l'encre, avec une coche ; un succès verrouillé reste sur le papier, simple contour, texte gris et cadenas. De même dans l'aperçu du Profil.
- **Finitions, dans le Profil** : un petit aperçu 3D avec la finition actuelle et le bouton « Personnaliser », qui ouvre l'écran **Finitions**.
- **Écran Finitions** : on choisit une tranche (papier, puis celles débloquées) et un ruban (aucun, puis ceux débloqués), avec un grand aperçu en 3D, tourné pour montrer la tranche et le ruban. Celles qui restent à débloquer sont seulement comptées, avec un bouton vers l'écran Succès. Le choix s'applique à tous les livres 3D. Il reste sur le téléphone et n'est pas dans la sauvegarde.

## Prochaine version (v1.1)

### 12. Progression du livre
- **Nombre de pages** : une nouvelle info du livre, facultative. Au scan, l'app la reprend d'Open Library, ou de la BnF si Open Library ne la donne pas. Sans certitude, elle laisse vide. Elle reste modifiable, comme le titre (1 à 99 999).
- **Où l'on en est** : la page enregistrée sur le livre (section 24).
- **Affichage** : sur la fiche d'un livre qui n'est pas terminé, et sur l'accueil pour les livres en cours. Une fine barre et un texte, au choix « Page 142 sur 380 » ou « 37 % ». Le pourcentage est arrondi à l'unité inférieure et ne dépasse pas 100 % (une page au-delà du total compte comme la dernière).
- **Pages ou pourcentage** : un appui long sur la progression passe d'un affichage à l'autre. Le choix vaut pour tous les livres, reste sur le téléphone et n'est pas dans la sauvegarde. Par défaut : les pages.
- Sans nombre de pages : pas de barre, « Page 142 » seul.
- Le nombre de pages est dans la sauvegarde. Une sauvegarde de la v1 s'importe toujours : ses livres n'ont pas de nombre de pages.
- Lecteur d'écran : « Page 142 sur 380, 37 % », et l'action « Afficher en pourcentage » (ou « en pages ») à la place de l'appui long.

### 13. Minuteur sur l'écran verrouillé (Android d'abord)
- Pendant une séance, une notification « Lecture en cours » montre le titre du livre et le temps qui défile. Elle est visible sur l'écran verrouillé et reste affichée jusqu'à la fin de la séance.
- Deux boutons : « Pause » (ou « Reprendre ») et « Terminer ». Pause et reprise agissent sans déverrouiller ni ouvrir l'app, à l'heure exacte de l'appui, même si l'app a été fermée.
- « Terminer » met la séance en pause, puis ouvre l'écran de fin habituel (durée modifiable, où l'on s'est arrêté) une fois le téléphone déverrouillé. Annuler une séance se fait toujours dans l'app.
- Pause, reprise, fin ou annulation dans l'app mettent la notification à jour ou la retirent.
- La première fois que l'on lance le minuteur, Android demande l'autorisation d'afficher des notifications. Si elle est refusée, le minuteur marche comme avant, sans notification.
- **Écran de séance (v1.2)** : si Libre est à l'écran quand on verrouille le téléphone, rallumer l'écran montre la séance en grand, sans déverrouiller : le livre en 3D, le titre, le temps, et trois boutons, pause (ou reprise), terminer et « Déverrouiller ». Rien d'autre de l'app n'est visible ni accessible.
  - « Terminer » met en pause, demande de déverrouiller, puis ouvre l'écran de fin. Si l'on renonce à déverrouiller, la séance reste en pause.
  - Sans séance, l'app reste derrière le verrouillage. Depuis une autre app, seule la notification est visible. À partir d'Android 8.1.
- **Android seulement** dans la v1.1. Sur iPhone, une Live Activity viendra dans un second temps. En attendant, rien ne change sur iPhone.

## Version 1.2

« Reprendre » (section 5), l'activité courte (section 1), l'export en un seul bouton (section 9) et l'écran de séance (section 13) sont décrits plus haut.

### 14. Police adaptée à la dyslexie
- **Dans les Réglages**, une case à cocher, « Police adaptée à la dyslexie », passe toute l'app dans une police plus lisible, comme sur une liseuse : tout de suite, sans redémarrer, et dès le premier écran aux lancements suivants. Par défaut : la police habituelle.
- **La police** (changée dans la 1.6) est Atkinson Hyperlegible Next (licence libre SIL OFL), livrée avec l'app : aucun téléchargement. Des lettres sobres, dessinées pour ne pas se confondre (b et d, l, I et 1, O et 0), à la hauteur habituelle et un peu plus espacées. OpenDyslexic, utilisée jusqu'à la 1.5, était trop marquée et trop large.
- Restent dans la police du téléphone : ce que le système affiche lui-même (alertes, calendrier, notification du minuteur).
- Si la police ne se charge pas, l'app marche avec la police habituelle.
- Le choix reste sur le téléphone et n'est pas dans la sauvegarde.

### 15. Nouveautés après une mise à jour
- Au premier passage sur l'accueil après une mise à jour, une petite feuille monte du bas de l'écran et présente les changements en quatre ou cinq lignes courtes, avec un bouton « Compris ».
- Une seule fois par version. Jamais à la première installation, ni par-dessus la présentation. Si un succès est aussi à célébrer, sa feuille vient après.
- Une version sans nouveautés écrites n'affiche rien. Les textes sont dans l'app : aucune requête.
- Une nouveauté propre à une plateforme n'est annoncée que sur celle-ci.

### 16. Mascotte
- Le corgi de l'icône, plongé dans un livre, apparaît quand il n'y a encore aucun livre, sur l'accueil et dans la bibliothèque, et dans la feuille des nouveautés. Nulle part ailleurs : il reste une surprise.
- Il est décoratif : un lecteur d'écran l'ignore.

## Version 1.3

La semaine jour par jour (section 1), la présentation allégée (section 10), les succès plus contrastés (section 11) et l'état « abandonné » (section 5) sont décrits plus haut.

### 17. Importer depuis une autre app
- **Babelio, Goodreads et StoryGraph**, à partir du fichier CSV que chacun laisse exporter. L'app reconnaît la source toute seule ; un autre fichier est refusé sans rien changer. Une sauvegarde Libre choisie ici est reconnue, et l'app renvoie vers « Importer une sauvegarde ».
- **Deux entrées** : à la dernière page de la présentation, « J'ai déjà une liste ailleurs » ; dans les Réglages, sous les données, « Importer depuis une autre app ».
- **Le parcours**, sur un écran : choisir son app, lire en quelques étapes comment obtenir le fichier, « Choisir le fichier », vérifier l'aperçu, ajouter. Qui n'a pas encore son fichier peut revenir plus tard par les Réglages, et l'écran le dit.
- **L'aperçu**, avant toute écriture : combien de livres terminés, en cours, à lire et abandonnés, combien sont déjà là, combien n'ont pas de date de fin, combien de lignes sont illisibles. Il dit aussi ce qui n'est pas repris (les étoiles : dans Libre, on classe), et ce qui sort du téléphone (les ISBN, pour les couvertures).
- **L'import ajoute, il ne remplace jamais** : un livre déjà présent ne change pas. Importer deux fois le même fichier ne crée pas de doublon, même sans ISBN. Tout est ajouté, ou rien en cas d'erreur.
- **Repris** : titre, auteur, ISBN, état, date d'ajout, date de fin, et selon la source le nombre de pages, la critique et les notes privées (elles deviennent des notes) et le genre s'il est certain. Un livre abandonné arrive « abandonné » ; un livre en pause, « en cours ». Aucun temps de lecture n'est inventé.
- **Terminé sans date** : le livre garde une date de fin inconnue. Il compte dans le total des livres terminés, pas dans l'année. La sauvegarde l'accepte ; les anciennes sauvegardes s'importent toujours.
- **Ensuite** : les succès atteints par l'import sont acquis sans feuille de célébration. Les livres terminés sont à classer quand on veut, l'onglet Classement en montre vingt à la fois. Les couvertures arrivent peu à peu, et reprennent au lancement suivant si l'app a été fermée.

### 18. Site vitrine
- Une page en français qui présente Libre et permet de la télécharger, dans le dossier `site/`, hébergée sur Vercel. Statique : pas de serveur à nous, pas de compte.
- **Mêmes principes que l'app** : aucun cookie, aucun suivi, aucune police ni aucun script chargés d'un autre site.
- **Un livre qui raconte l'app** : en défilant, il s'ouvre et ses pages se tournent, une idée par double page. Peu de texte : un mot, une phrase, une image. Les succès ne sont ni listés ni comptés.
- **Télécharger** : l'APK Android de la dernière version publiée sur GitHub, avec la version d'Android nécessaire et la marche à suivre. Pour iPhone, le site dit simplement que l'app n'est pas encore disponible.
- **Devenir testeur** : un formulaire (adresse du compte Google, modèle du téléphone facultatif) pour le test fermé que Google demande avant le Play Store. Il prépare un e-mail que la personne envoie elle-même ; le site ne reçoit et ne garde rien.
- Rien d'inventé : ni avis, ni chiffres d'utilisateurs, ni fonction absente de l'app.
- Lisible sur téléphone comme sur ordinateur, au clavier et au lecteur d'écran ; animations réduites respectées.

### 19. Bilan d'un livre terminé
- **Quand** : on passe un livre à « Terminé » sur sa fiche, et il a au moins un temps de lecture. Sans temps, rien ne s'affiche. Un livre importé terminé n'a pas de bilan à l'arrivée.
- **Une feuille**, comme celle d'un succès, au retour sur la fiche après le classement : « Livre terminé », le titre, le temps total en gros, puis le bilan. Un bouton « Compris ». Elle revient à chaque passage à « Terminé » : un livre remis « en cours » par erreur retrouve son bilan.
- **Le bilan** : le nombre de séances et la durée moyenne d'une séance (« 12 séances, 35 min en moyenne » ; avec une seule séance, « 1 séance », sans moyenne), la période (« Du 3 mars 2026 au 12 avril 2026 », ou « Le 3 mars 2026 » si tout tient en un jour), et la grille des douze mois du Profil, avec les seuls temps de ce livre, finie au jour où il est terminé.
- **Sur la fiche** d'un livre terminé avec au moins un temps, le même bilan reste visible, au-dessus de l'historique des temps.
- La période va de la première séance au jour où le livre est terminé (ou à la dernière séance si elle vient après). Les moyennes sont arrondies à la minute.

## Version 1.4

### 20. Rappel de sauvegarde
- **Pourquoi** : l'export est la seule sauvegarde. Un téléphone perdu ne doit pas emporter des mois de lectures parce que rien ne l'a rappelé.
- **Quand** : une carte sur l'accueil, dès que la bibliothèque compte au moins 20 éléments (livres, temps de lecture et notes) de plus qu'à la dernière sauvegarde, ou 20 en tout si l'app n'en connaît aucune. Jamais une notification, jamais une feuille qui s'impose.
- **La carte**, sous « Cette semaine » : « Vos lectures n’existent que sur ce téléphone. », puis « Dernière sauvegarde : 3 mars 2026. » si l'app en connaît une. Deux boutons : « Sauvegarder », qui ouvre les Réglages, et « Plus tard », qui la cache trente jours.
- **Compte comme sauvegarde** : un fichier enregistré sur le téléphone, une feuille de partage refermée (l'app ne peut pas savoir si l'envoi a abouti), une sauvegarde Libre importée.
- Ces repères restent sur le téléphone et ne sont pas dans la sauvegarde.

### 21. Photos dans la sauvegarde
- Le fichier exporté contient les couvertures prises en photo. Il reste un seul fichier JSON.
- **Limite** : 40 Mo de photos dans le fichier (environ 30 Mo d'images), les plus récentes d'abord. Les photos en trop ou illisibles sont laissées de côté, et l'app le dit après l'export : « 12 photos ne sont pas dans la sauvegarde. » (« 1 photo n’est pas dans la sauvegarde. »)
- À l'import, la photo du fichier devient la couverture du livre, à la place de celle du téléphone. Un livre sans photo dans le fichier garde la couverture que le téléphone a pour lui.
- Si des photos ne peuvent pas être écrites, le reste est importé et l'app le dit : « 2 photos n’ont pas pu être reprises. » (« 1 photo n’a pas pu être reprise. »)
- Les anciennes sauvegardes s'importent toujours. Une version plus ancienne de Libre refuse ce fichier et le dit.
- Un fichier trop lourd ou illisible n'est jamais dit invalide : « Ce fichier n’a pas pu être lu. », puis « Il est peut-être trop lourd pour ce téléphone. Gardez-le : vos données n’ont pas changé. »

### 22. Signaler un problème (version 1.6)
- Reporté de la 1.4.0. Adresse choisie par Maxime le 31/12/2026 : `support@libre.maximeder.fr`.
- **Dans les Réglages, et sur l'écran d'erreur** : « Signaler un problème ». Le bouton ouvre l'app d'e-mail du téléphone avec un message prêt, que l'on relit, complète et envoie soi-même. Libre n'envoie rien.
- **Le message** contient l'état de l'app : la version de Libre, le système et sa version, le modèle du téléphone (Android), la taille de l'écran et celle du texte. Rien sur les livres ni les lectures.
- **La dernière erreur** est jointe, avec sa date : celle de l'écran d'erreur, ou celle qui a fermé l'app la fois d'avant. Seule la dernière est gardée, sur le téléphone. Un plantage du code natif n'est pas enregistré.
- Si aucune app d'e-mail ne s'ouvre, l'app affiche l'adresse.

## Version 1.5

### 23. L'état du livre sur une ligne
- Les quatre états restent en toutes lettres : « PAL » et « DNF » ne parlent qu'aux lecteurs assidus. Chaque case prend la largeur de son mot, au lieu d'un quart de la ligne.
- Une seule ligne sur un téléphone de 360 points ou plus avec la police habituelle. Deux lignes, puis quatre, seulement quand un mot serait coupé : écran plus étroit ou police agrandie.

### 24. La page où l'on en est
- **Sur le livre, pas dans une note.** Une seule page par livre, de 1 à 99 999. Une page au-delà du total compte comme la dernière.
- **La changer** : sur la fiche, toucher la progression (« Page 142 sur 380 », avec « Changer » souligné au bout de la ligne) ouvre un panneau « Où en êtes-vous ? » avec un seul champ, « Page », et « Enregistrer ». Un champ vide efface la page. Sans page, un livre en cours montre « Indiquer ma page ». Un livre terminé ne montre ni l'un ni l'autre.
- **En fin de séance** : le même champ, facultatif, avec « Vous étiez page 142. » s'il y en a une et que le livre n'est pas terminé. Vide, la page ne change pas. « Ajouter une note » déplie un champ « Quelques mots » ; la note prend la page saisie.
- Changer de page n'apparaît pas dans l'activité récente, mais fait passer le livre en premier sur l'accueil.
- **Mise à jour depuis la 1.4** : chaque livre reprend la page de sa dernière note qui en porte une. Les notes sans texte sont ensuite supprimées, y compris celles qui n'ont qu'un chapitre. Les notes écrites ne changent pas.
- **Sauvegarde** : la page est dans le fichier. Une sauvegarde plus ancienne s'importe toujours, avec la même reprise. Une version plus ancienne de Libre refuse le nouveau fichier et le dit.

### 25. Profil et Réglages
- **Profil**, dans l'ordre : douze mois ; temps total et livres terminés, côte à côte (l'un sous l'autre si la place manque) ; genres ; succès ; finitions. « Tout voir » et « Personnaliser » sont sur la ligne du titre de leur section, plus en grands boutons.
- **Réglages**, un écran de lignes simples :
  - **Affichage** : « Police adaptée à la dyslexie ».
  - **Mes données** : « Exporter mes données » (« Livres, temps, notes et photos de couverture. »), « Importer une sauvegarde » (« Remplace vos données actuelles. »), « Importer depuis une autre app » (« Babelio, Goodreads ou StoryGraph. »).
  - **À propos** : « Revoir la présentation », « Signaler un problème » (section 22), puis en petit et en gris la version installée : « Libre 1.6.0 ».

## Charte graphique

- **Base liseuse** : fond crème type papier, texte encre presque noir, police à empattements pour les titres et les textes, beaucoup d'espace. La base reste calme.
- **Une touche de peps** : quelques aplats et dégradés doux à grain (pêche, lavande, jaune beurre, sauge), sur les cartes, les chiffres et la vue annuelle. Le texte reste à l'encre. Une ou deux couleurs par écran, jamais partout.
- **La couleur vient aussi des livres** : derrière un livre en 3D, un halo dégradé à grain, tiré de sa couverture.
- **Typographie** : très gros titres et très gros chiffres, petits libellés techniques en capitales espacées. Cartes simples aux coins arrondis, sans ombre portée.
- **Livre en 3D** : couverture réelle, dos et tranche de pages créés par l'app, car seule la couverture avant est disponible. Sans couverture, une couverture typographique avec titre et auteur.
- **Mouvement** : réservé aux moments qui comptent, c'est-à-dire la présentation du premier lancement, le scan, l'ouverture d'une fiche, le rangement dans un classement. Le reste est sobre et immédiat. Si le téléphone demande de réduire les animations, elles sont remplacées par un fondu.
- **Écrans vides** : ils assument le vide, dans l'esprit « il n'y a rien, et c'est voulu ».
- Contraste du texte d'au moins 4,5:1.
- **Logo** : fourni par Maxime. En attendant, le mot « Libre » en police de titre.

Inspirations : dossier « Libre charte » de Maxime. On en garde les gros titres et chiffres, les cartes arrondies colorées, les dégradés à grain, les boutons ronds, la barre de navigation sombre et les petits libellés techniques.

## Technique

- Expo et TypeScript, iOS et Android, un seul code.
- Développement dans Expo Go : uniquement des bibliothèques compatibles avec Expo Go. SDK 58, la version prise en charge par l'Expo Go de l'App Store (58.0.9, vérifié le 17/12/2026).
- **Exception à partir de la v1.1** : le minuteur sur l'écran verrouillé (section 13) est du code natif propre à chaque plateforme, dans un module Expo du projet. On le teste dans une app de développement (*development build*). Sans ce module, par exemple dans Expo Go, la fonction se cache et le reste de l'app marche comme avant.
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
- Quand le clavier s'ouvre, le champ où l'on écrit vient au milieu de la place qui reste. Une longue note suit le curseur.
- Animations et gestes à 60 images par seconde, calculés hors du fil JavaScript.
- Bibliothèque fluide avec 1 000 livres : liste virtualisée, couvertures affichées en petite taille.
- Aucun écran n'attend le réseau pour s'afficher.

## Hors périmètre v1

- **IA (plus tard)** : recommandations « Que lire ensuite ? » avec la propre clé API de l'utilisateur (Anthropic, Gemini, OpenAI), puis aide à la compréhension d'un livre. Les recommandations ont été codées puis retirées de la v1 le 20/12/2026 ; le code et leur spec sont gardés sur la branche `ia`.
- **Synchronisation automatique (plus tard)** : via Google Drive ou un serveur, à choisir. Un serveur reviendrait sur le principe « aucun compte, aucun serveur ».
- Boutons du minuteur sur l'écran verrouillé : sur Android dans la v1.1 (section 13), sur iPhone plus tard.
- Lecture d'EPUB ou de PDF, compte, statistiques au-delà de l'accueil et du Profil, rappels, mode sombre.
- Bouton de don dans l'app : en v1, le lien de don est sur la page de téléchargement.
- Publication sur les stores.
