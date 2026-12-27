# Libre : documentation technique

Pour les agents IA et pour Maxime. La spec produit fait autorité : [../spec.md](../spec.md). Cette doc décrit le code tel qu'il est à la version 1.5.0 (page en cours sur le livre, état sur une ligne, Profil allégé, écran Réglages).

## L'app

Libre est un carnet de lecture pour livres papier, sur iOS et Android. On scanne le code-barres d'un livre, l'app cherche titre, auteur, nombre de pages et couverture (Open Library, puis la BnF) et l'affiche en 3D. On note son temps de lecture (minuteur ou saisie), ses notes et la page où l'on en est, on classe les livres terminés, on consulte ses chiffres, on exporte et importe une sauvegarde JSON. Une présentation au premier lancement, et des succès qui offrent des finitions (ruban, tranche). Aucun compte, aucun serveur à nous : tout vit dans SQLite sur le téléphone. Seul l'ISBN part sur le réseau.

## Pile technique

Versions lues dans [package.json](../../package.json) et [.nvmrc](../../.nvmrc).

| Brique | Version |
|---|---|
| Node | 26 (`.nvmrc`) |
| Expo SDK | `expo` ~58.1.5, lancé dans Expo Go |
| App de développement Android | `expo-dev-client` ~58.0.23, seulement pour le module `reading-notification` |
| React / React Native | 19.3.0 / 0.88.2 |
| TypeScript | ~6.0.3, `strict` et `noUncheckedIndexedAccess` |
| Navigation | `expo-router` ~58.1.2 (pile + `expo-router/js-tabs`) |
| Base | `expo-sqlite` ~58.0.20 |
| Fichiers | `expo-file-system` ~58.0.18 (API `File` / `Directory` / `Paths`) |
| Caméra, image | `expo-camera` ~58.0.15, `expo-image-manipulator` ~58.0.16 |
| Partage | `expo-sharing` ~58.0.25 |
| Animations | `react-native-reanimated` 4.7.1, `react-native-worklets` 0.13.3 |
| Gestes | `react-native-gesture-handler` ~3.3.0 |
| Classement glissé | `react-native-reorderable-list` ^0.18.3 |
| Calendrier | `@react-native-community/datetimepicker` 9.2.1 |
| Icônes | `@expo/vector-icons` ^15.0.2 (famille Feather seulement) |
| Tests | `jest` ~30.5.2, `jest-expo` ~58.0.18, `node:sqlite` |
| Lint | `eslint` ^9.39.5, `eslint-config-expo` ~58.0.4, `typescript-eslint` ^8.76.0 |

`react-dom` 19.3.0 est déclaré mais ne sert pas à l'app : sans lui, npm choisit une version incompatible et `npm install` échoue.

## Je veux… → lis

| Je veux… | Fichier |
|---|---|
| installer, lancer, vérifier, utiliser un émulateur | [demarrer.md](demarrer.md) |
| savoir où vit quel code, les routes et leurs paramètres | [architecture.md](architecture.md) |
| toucher au schéma SQLite, aux réglages (`settings`), aux succès calculés, aux dates, aux transactions, aux fichiers de couverture | [donnees.md](donnees.md) |
| comprendre un parcours (scan, minuteur, classement, import, import depuis une autre app, premier lancement, succès, finitions) | [flux.md](flux.md) |
| ajouter ou modifier un appel réseau, savoir ce qui part du téléphone | [reseau-et-vie-privee.md](reseau-et-vie-privee.md) |
| faire un écran, choisir un composant, une couleur, une animation, toucher au livre 3D (faces, ruban, tranche) | [ui.md](ui.md) |
| écrire ou lancer un test, tester sans réseau | [tests.md](tests.md) |
| comprendre les contrôles, la CI, les agents, ajouter une dépendance ou une adresse réseau | [pipeline.md](pipeline.md) |
| connaître les règles du code, les hooks maison, les pièges déjà rencontrés | [conventions.md](conventions.md) |

## Règles d'or

1. Lis la spec avant de changer un comportement. En cas d'écart entre spec et code, demande à Maxime.
2. Node 26. Vérifie `node -v` avant toute commande.
3. Expo Go, sauf le module `reading-notification`, testé dans l'app de développement ([demarrer.md](demarrer.md)). Sans lui, l'app marche quand même. Pas d'autre module natif, pas de dossier `ios/` ou `android/` versionné à la racine. Installe avec `npx expo install`, versions stables.
4. Seul l'ISBN quitte le téléphone. Pas de compte, de serveur, de suivi, de pub.
5. Les écrans affichent. La logique et le SQL vivent dans les modules de domaine, prennent `db` et `now` en paramètres, et sont testés.
6. Pas de `any`, de `as` ni de `!` hors tests. Toute donnée extérieure est validée avant d'être typée.
7. Fichiers de moins de 150 lignes. Code et commentaires en anglais, interface en français.
8. Toute transaction passe par `inTransaction`, jamais imbriquée.
9. Un jour de lecture est une date locale `YYYY-MM-DD` ; un instant est un ISO UTC.
10. `npm run check` doit passer. Le hook pre-commit le lance de toute façon, et la CI sur chaque PR ([pipeline.md](pipeline.md)).
11. Commits courts, en français, au style de `git log`.
