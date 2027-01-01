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

Pour ajouter un paquet Expo ou React Native : `npx expo install <paquet>`, qui choisit la version compatible avec le SDK 58. Versions stables seulement, jamais de bêta. Toute nouvelle dépendance doit marcher dans Expo Go (seule exception : `expo-dev-client`, outil de l'app de développement).

## Lancer : Expo Go

```sh
npm start          # expo start --go
```

Puis scanner le QR code : avec l'appareil photo sur iPhone, avec Expo Go sur Android. Téléphone et ordinateur sur le même réseau. Touches `a` et `i` pour ouvrir l'émulateur Android ou le simulateur iOS.

Pourquoi Expo Go :
- La spec impose de développer dans Expo Go (sauf le module de la notification, voir plus bas), donc uniquement des bibliothèques qu'il embarque (SDK 58, version de l'Expo Go de l'App Store).
- [app.json](../../app.json) déclare `android.package` et `ios.bundleIdentifier` (`app.libre`) pour les builds natifs de la CI et l'APK. Pour développer, garder `--go` : `expo-dev-client` étant installé, `expo start` seul vise l'app de développement. La touche `s` change de mode.
- Les scripts `start`, `android` et `ios` de `package.json` posent `EXPO_NO_REDIRECT_PAGE=1` : sinon, même avec `--go`, le QR code mène à une page qui demande quelle app ouvrir. Cette écriture ne marche pas dans l'invite de commandes de Windows : y définir la variable, puis lancer `npx expo start --go`.
- `/ios` et `/android` sont dans [.gitignore](../../.gitignore) : ces dossiers sont régénérés. Le seul code natif versionné est dans `modules/`.

Le lanceur de l'app est `expo-router/entry` (`main` de `package.json`). Les écrans sont dans `src/app/`.

## App de développement Android

Seulement pour travailler sur [modules/reading-notification](../../modules/reading-notification) (notification du minuteur) : Expo Go n'a pas ce module, et `src/timer/lockScreen.ts` n'y fait donc rien.

Il faut un JDK 17 (`JAVA_HOME`), le SDK Android (`ANDROID_HOME`) et un émulateur ouvert ou un téléphone en débogage USB. Sous Windows, en plus :
- chemins longs activés (`LongPathsEnabled` à 1 dans le registre) ;
- CMake 4 du SDK : le ninja du CMake 3.22 par défaut échoue sur les chemins de plus de 260 caractères de reanimated ;
- pas de lecteur `subst` : il casse l'autolinking d'Expo.

```sh
npx expo prebuild --platform android --clean --no-install   # crée android/, en effaçant l'ancien
```

Puis, sous Windows, écrire `android/local.properties` (effacé par chaque `--clean`), avec des `/` et les chemins de sa machine :

```properties
sdk.dir=C:/Users/<nom>/AppData/Local/Android/Sdk
cmake.dir=C:/Users/<nom>/AppData/Local/Android/Sdk/cmake/<version 4>
```

```sh
npm run android:dev                 # compile, installe, ouvre l'app et lance Metro
npm run android:dev -- --device     # choisir l'appareil
```

- Ensuite, `npx expo start --dev-client` suffit tant que le code natif ne change pas. Relancer `android:dev` après une modification Kotlin, et `prebuild --clean` après un changement de plugin dans `app.json` ou de version d'Expo.
- L'app de développement et l'APK livré ont le même identifiant (`app.libre`) : installer l'une remplace l'autre. Sur un téléphone qui contient de vraies lectures, exporter une sauvegarde avant.
- `addGeneratedScheme: false` dans `app.json` : sinon `expo-dev-client` ajoute l'adresse `exp+libre://` au manifeste principal, donc aussi à l'APK livré. L'app de développement s'ouvre avec `libre://`, lu dans `android/` ; sans ce dossier, ajouter `--scheme libre`.
- L'écran de développement, ses activités et ses permissions sont dans `src/debug` des paquets `expo-dev-*` : un build release ne les prend pas. Sur iOS, `expo-dev-client` ajoute des clés de réseau local à l'`Info.plist`, qu'un script retire en release. La CI contrôle les deux.

## Commandes

| Commande | Effet |
|---|---|
| `npm run check` | [scripts/check.mjs](../../scripts/check.mjs) : types, lint, tests et gardes, en parallèle (environ 20 s). Doit passer avant chaque commit. |
| `npm run android:dev` | `expo run:android` : app de développement, voir plus haut |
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
- Un ISBN utile : `9782017080114` (Red Rising), absent d'Open Library et trouvé à la BnF. Sans caméra, on ouvre directement le formulaire par un lien Expo Go (adresse affichée par `npm start`) :
  ```sh
  adb shell am start -a android.intent.action.VIEW -d "exp://<ip>:8081/--/nouveau?isbn=9782017080114"
  ```

## Simulateur iOS

Le simulateur n'a pas de caméra : le scan et la photo de couverture ne s'y testent pas. « Saisir à la main » et le reste de l'app, oui.
