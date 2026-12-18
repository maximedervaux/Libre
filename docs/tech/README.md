# Libre : documentation technique

Pour les agents IA et pour Maxime. La spec produit fait autorité : [../spec.md](../spec.md). Cette doc décrit le code tel qu'il est sur la branche `adoption` (v1, présentation, succès, finitions du livre 3D, assistant IA).

## L'app

Libre est un carnet de lecture pour livres papier, sur iOS et Android. On scanne le code-barres d'un livre, l'app cherche titre, auteur et couverture (Open Library, puis la BnF) et l'affiche en 3D. On note son temps de lecture (minuteur ou saisie), ses notes et son repère, on classe les livres terminés, on consulte ses chiffres, on exporte et importe une sauvegarde JSON. Une présentation au premier lancement, des succès qui offrent des finitions (ruban, tranche), et, si l'on colle sa propre clé, des recommandations par une IA. Aucun compte, aucun serveur à nous : tout vit dans SQLite sur le téléphone. Sans clé d'IA, seul l'ISBN part sur le réseau.

## Pile technique

Versions lues dans [package.json](../../package.json) et [.nvmrc](../../.nvmrc).

| Brique | Version |
|---|---|
| Node | 26 (`.nvmrc`) |
| Expo SDK | `expo` ~58.1.4, lancé dans Expo Go uniquement |
| React / React Native | 19.3.0 / 0.88.2 |
| TypeScript | ~6.0.3, `strict` et `noUncheckedIndexedAccess` |
| Navigation | `expo-router` ~58.1.1 (pile + `expo-router/js-tabs`) |
| Base | `expo-sqlite` ~58.0.19 |
| Fichiers | `expo-file-system` ~58.0.18 (API `File` / `Directory` / `Paths`) |
| Caméra, image | `expo-camera` ~58.0.15, `expo-image-manipulator` ~58.0.16 |
| Partage | `expo-sharing` ~58.0.24 |
| Coffre sécurisé (clé d'IA) | `expo-secure-store` ~58.0.4 |
| IA Anthropic | `@anthropic-ai/sdk` ^1.22.0 (OpenAI et Gemini : `fetch`) |
| Animations | `react-native-reanimated` 4.7.1, `react-native-worklets` 0.13.3 |
| Gestes | `react-native-gesture-handler` ~3.3.0 |
| Classement glissé | `react-native-reorderable-list` ^0.18.3 |
| Calendrier | `@react-native-community/datetimepicker` 9.2.1 |
| Icônes | `@expo/vector-icons` ^15.0.2 (famille Feather seulement) |
| Tests | `jest` ~30.5.2, `jest-expo` ~58.0.17, `node:sqlite` |
| Lint | `eslint` ^9.39.5, `eslint-config-expo` ~58.0.4, `typescript-eslint` ^8.76.0 |

`react-dom` 19.3.0 est déclaré mais ne sert pas à l'app : sans lui, npm choisit une version incompatible et `npm install` échoue.

## Je veux… → lis

| Je veux… | Fichier |
|---|---|
| installer, lancer, vérifier, utiliser un émulateur | [demarrer.md](demarrer.md) |
| savoir où vit quel code, les routes et leurs paramètres | [architecture.md](architecture.md) |
| toucher au schéma SQLite, aux réglages (`settings`), aux succès calculés, à la clé dans le coffre, aux dates, aux transactions, aux fichiers de couverture | [donnees.md](donnees.md) |
| comprendre un parcours (scan, minuteur, classement, import, premier lancement, succès, finitions, clé d'IA, recommandations) | [flux.md](flux.md) |
| ajouter ou modifier un appel réseau, un appel à une IA, savoir ce qui part du téléphone | [reseau-et-vie-privee.md](reseau-et-vie-privee.md) |
| faire un écran, choisir un composant, une couleur, une animation, toucher au livre 3D (faces, ruban, tranche) | [ui.md](ui.md) |
| écrire ou lancer un test, tester sans réseau (IA : `fetch`, client du SDK, coffre injectés) | [tests.md](tests.md) |
| connaître les règles du code, les hooks maison, les pièges déjà rencontrés | [conventions.md](conventions.md) |

## Règles d'or

1. Lis la spec avant de changer un comportement. En cas d'écart entre spec et code, demande à Maxime.
2. Node 26. Vérifie `node -v` avant toute commande.
3. Expo Go seulement : pas de module natif, pas de dossier `ios/` ou `android/`. Installe avec `npx expo install`, versions stables.
4. Sans clé d'IA, seul l'ISBN quitte le téléphone. Avec une clé, la liste des livres (jamais les notes) part chez le fournisseur choisi, seulement sur demande explicite (« Me proposer des livres », « D'autres idées »). Pas de compte, de serveur, de suivi, de pub.
5. Les écrans affichent. La logique et le SQL vivent dans les modules de domaine, prennent `db` et `now` en paramètres, et sont testés.
6. Pas de `any`, de `as` ni de `!` hors tests. Toute donnée extérieure est validée avant d'être typée.
7. Fichiers de moins de 150 lignes. Code et commentaires en anglais, interface en français.
8. Toute transaction passe par `inTransaction`, jamais imbriquée.
9. Un jour de lecture est une date locale `YYYY-MM-DD` ; un instant est un ISO UTC.
10. `npm run check` doit passer. Le hook pre-commit le lance de toute façon.
11. Commits courts, en français, au style de `git log`.
