# Démarrer

## Node 26

La version est dans [.nvmrc](../../.nvmrc) (`26`). Avec nvm :

```sh
nvm install        # lit .nvmrc
nvm use
node -v            # doit afficher v26.x
```

Un shell non interactif (agent, script) ne charge pas toujours nvm. On peut alors préfixer le PATH. Exemple utilisé sur la machine de Maxime, à adapter à la version installée (`ls ~/.nvm/versions/node`) :

```sh
export PATH=$HOME/.nvm/versions/node/v26.15.0/bin:$PATH
```

## Installer

```sh
npm install        # lance aussi "prepare" : git config core.hooksPath .githooks
```

Pour ajouter un paquet Expo ou React Native : `npx expo install <paquet>`, qui choisit la version compatible avec le SDK 58. Versions stables seulement, jamais de bêta. Toute nouvelle dépendance doit marcher dans Expo Go.

## Lancer : Expo Go uniquement

```sh
npx expo start --go
```

Puis scanner le QR code : avec l'appareil photo sur iPhone, avec Expo Go sur Android. Téléphone et ordinateur sur le même réseau. Touches `a` et `i` pour ouvrir l'émulateur Android ou le simulateur iOS.

Pourquoi Expo Go :
- La spec impose de développer dans Expo Go, donc uniquement des bibliothèques qu'il embarque (SDK 58, version de l'Expo Go de l'App Store).
- [app.json](../../app.json) déclare `android.package` et `ios.bundleIdentifier` (`app.libre`) pour les builds natifs de la CI et l'APK. Pour développer, garder `--go` ; sinon, appuyer sur `s` pour repasser en mode Expo Go.
- `/ios` et `/android` sont dans [.gitignore](../../.gitignore) : aucun code natif n'est versionné.
- Conséquence : tout ce qui demande du code natif est hors périmètre (ex. boutons du minuteur sur l'écran verrouillé).

Le lanceur de l'app est `expo-router/entry` (`main` de `package.json`). Les écrans sont dans `src/app/`.

## Commandes

| Commande | Effet |
|---|---|
| `npm run check` | [scripts/check.mjs](../../scripts/check.mjs) : types, lint, tests et gardes, en parallèle (environ 20 s). Doit passer avant chaque commit. |
| `npm test` | `jest` (fuseau `Europe/Paris` fixé par `jest.config.js`) |
| `npm test -- src/books/isbn.test.ts` | un seul fichier |
| `npm test -- -t 'double tap'` | les tests dont le nom contient le texte |
| `npx tsc --noEmit` | types seuls |
| `npx eslint . --max-warnings 0` | lint seul ; un avertissement (ex. `max-lines`) fait échouer |
| `npx expo export --platform ios --output-dir dist` | bundle iOS ; doit finir par `Exported: dist` |
| `npx expo export --platform android --output-dir dist` | bundle Android |
| `npx expo-doctor` | vérifie la cohérence des versions avec le SDK |

`dist/` et `.expo/` sont ignorés par git et par ESLint.

## Le hook pre-commit

[.githooks/pre-commit](../../.githooks/pre-commit), activé par `npm install` (script `prepare`) :

```sh
. "$HOME/.nvm/nvm.sh" && nvm use --silent && PATH="$NVM_BIN:$PATH" && npm run check
```

Il charge nvm, passe sur la version de `.nvmrc` et lance `npm run check`. Un échec bloque le commit : corriger, ne pas contourner avec `--no-verify`. Si le hook ne se lance pas, vérifier `git config core.hooksPath` (doit valoir `.githooks`).

## Émulateur Android

Les essais à l'écran se font d'abord sur Android.

- Utiliser un AVD jetable, créé pour l'essai, plutôt que l'émulateur personnel de quelqu'un. Exemple (l'image système dépend de ce qui est installé, voir `sdkmanager --list_installed`) :
  ```sh
  avdmanager create avd -n libre-essai -k "system-images;android-36;google_apis;arm64-v8a"
  emulator -avd libre-essai -camera-back none -camera-front none
  ```
- Caméras : les couper (`none`) suffit pour tester le parcours « caméra indisponible » et la saisie à la main. Pour tester un vrai scan, utiliser la scène virtuelle (`-camera-back virtualscene`) et y afficher l'image d'un code-barres EAN-13 depuis les contrôles étendus de l'émulateur (Camera → Virtual scene images). Vérifier les options exactes avec `emulator -help`.
- Ne jamais lancer `-read-only` ni `-wipe-data` sur l'émulateur de quelqu'un : `-wipe-data` efface ses données, et un AVD déjà ouvert en écriture ne doit pas être partagé. Ces options ne sont acceptables que sur un AVD jetable.
- Pour remettre l'app à zéro sans toucher à l'AVD : effacer les données d'Expo Go (Réglages → Apps → Expo Go → Stockage).
- Un ISBN utile : `9782017080114` (Red Rising), absent d'Open Library et trouvé à la BnF. Sans caméra, on ouvre directement le formulaire par un lien Expo Go (adresse affichée par `npx expo start`) :
  ```sh
  adb shell am start -a android.intent.action.VIEW -d "exp://<ip>:8081/--/nouveau?isbn=9782017080114"
  ```

## Simulateur iOS

Le simulateur n'a pas de caméra : le scan et la photo de couverture ne s'y testent pas. « Saisir à la main » et le reste de l'app, oui.
