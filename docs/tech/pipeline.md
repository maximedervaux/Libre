# Pipeline et agents

## En local

`npm run check` lance [scripts/check.mjs](../../scripts/check.mjs) : tout tourne en même temps, chaque échec est affiché, un seul suffit à refuser. Le hook pre-commit le lance avant chaque commit.

| Étape | Contrôle |
|---|---|
| types | `tsc --noEmit` |
| lint | ESLint, zéro avertissement |
| tests | Jest |
| gardes | [scripts/guards.mjs](../../scripts/guards.mjs), voir ci-dessous |
| tests des scripts | `node --test` sur les gardes et le hook de Claude Code |

Les gardes refusent, dans `src/` et `modules/` (TypeScript, JavaScript, Kotlin, Swift) :
- une adresse réseau hors de `ALLOWED_HOSTS` (Open Library et la BnF), hors tests ;
- une dépendance absente de `ALLOWED_DEPENDENCIES` ou `ALLOWED_DEV_DEPENDENCIES` : l'ajouter à la liste dans le même commit, avec la raison ;
- `eslint-disable` (ESLint ignore de toute façon ses commentaires : `noInlineConfig`), `@ts-ignore`, `@ts-nocheck` ;
- un test isolé ou ignoré (`only`, `skip`, `todo`, `failing`) ;
- `allowBackup` autre que `false` dans `app.json` ;
- une transaction ouverte sans `inTransaction`.

Une adresse construite par morceaux échappe à la garde : la relecture reste nécessaire.

## Sur GitHub

[ci.yml](../../.github/workflows/ci.yml), sur chaque PR et sur `main` :

| Job | Contrôle |
|---|---|
| `check` | `npm run check` sous Linux |
| `bundles` | `expo-doctor`, bundles iOS et Android |
| `android` | tests Kotlin du module natif, puis APK release (arm64 et x86_64), sans trace de l’app de développement, téléchargeable dans l’artefact `apk`, et App Bundle pour le Play Store, artefact `aab` |
| `ios` | compilation pour le simulateur, sans signature |
| `e2e` | l'APK sur un émulateur, mise à jour depuis l'APK de la branche de base (données intactes), puis parcours [.maestro/](../../.maestro/) ; captures dans l'artefact `maestro` |

`ios` compile l'app mais ne la lance pas : les essais sur iPhone restent manuels, avec Expo Go. Les actions sont fixées par leur empreinte ; les mettre à jour à la main.

## Publier une version

La CI signe ses APK avec la clé de test du modèle Expo, publique. L'APK publié est celui de l'artefact `apk`, signé de nouveau avec la clé privée de Libre : elle reste hors du dépôt et hors de GitHub, chez Maxime. Empreinte SHA-256 du certificat : `304c0acc331d915651e7bcddc3ec7d51bae6acea17588a469c8c6706caa8c4a1`.

1. Augmenter `version` et `android.versionCode` dans `app.json`, attendre une CI verte, télécharger l'artefact `apk`.
2. `apksigner sign --ks <clé> --ks-key-alias libre --ks-pass file:<mot de passe> --out Libre-X.Y.Z.apk app-release.apk`
3. `apksigner verify --print-certs Libre-X.Y.Z.apk` : l'empreinte doit être celle ci-dessus.
4. `gh release create vX.Y.Z Libre-X.Y.Z.apk`, sur le commit construit par la CI.

Android refuse une mise à jour signée par une autre clé : sans cette clé, plus aucune mise à jour possible. Un APK de la CI ne s'installe donc pas par-dessus une version publiée.

### Pour le Play Store

Le Play Store refuse les APK pour une nouvelle app : lui donner l'artefact `aab` du même commit, signé avec la clé de Libre. `apksigner` ne signe pas ce format ; retirer d'abord la signature de test, sinon le fichier en porte deux.

```sh
zip -d app-release.aab 'META-INF/*.SF' 'META-INF/*.RSA' 'META-INF/MANIFEST.MF'
jarsigner -keystore <clé> -signedjar Libre-X.Y.Z.aab app-release.aab libre
keytool -J-Duser.language=en -printcert -jarfile Libre-X.Y.Z.aab   # en français, keytool échoue ; une seule empreinte, celle ci-dessus
```

À l'inscription, choisir de fournir sa propre clé de signature à Google (Play App Signing), et non d'en laisser créer une : sinon la version du Play Store ne peut pas mettre à jour l'app installée depuis GitHub, ni l'inverse.

L'app cible l'API 36, valeur par défaut du SDK 58 d'Expo : c'est le minimum de Google pour une nouvelle app depuis le 31/08/2026. Le revérifier dans la Play Console avant l'envoi.

## Agents

[.claude/agents/](../../.claude/agents/) : `developpeur` réalise une tâche sans la committer, puis `relecteur-code` et `relecteur-plateformes` la relisent sans rien modifier. Un commit demande leurs deux accords et un contrôle vert. Maxime seul fusionne.

Le hook [no-bypass.mjs](../../.claude/hooks/no-bypass.mjs) refuse à Claude Code `--no-verify`, le push forcé, le push sur `main` et la fusion d'une PR. Il évite les faux pas ; le vrai verrou est la protection de `main` sur GitHub.
