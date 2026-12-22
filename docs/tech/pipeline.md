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
| `android` | tests Kotlin du module natif, puis APK release (arm64 et x86_64), sans trace de l’app de développement, téléchargeable dans l’artefact `apk` |
| `ios` | compilation pour le simulateur, sans signature |
| `e2e` | l'APK sur un émulateur, mise à jour depuis l'APK de la branche de base (données intactes), puis parcours [.maestro/](../../.maestro/) ; captures dans l'artefact `maestro` |

`ios` compile l'app mais ne la lance pas : les essais sur iPhone restent manuels, avec Expo Go. Les actions sont fixées par leur empreinte ; les mettre à jour à la main.

## Agents

[.claude/agents/](../../.claude/agents/) : `developpeur` réalise une tâche sans la committer, puis `relecteur-code` et `relecteur-plateformes` la relisent sans rien modifier. Un commit demande leurs deux accords et un contrôle vert. Maxime seul fusionne.

Le hook [no-bypass.mjs](../../.claude/hooks/no-bypass.mjs) refuse à Claude Code `--no-verify`, le push forcé, le push sur `main` et la fusion d'une PR. Il évite les faux pas ; le vrai verrou est la protection de `main` sur GitHub.
