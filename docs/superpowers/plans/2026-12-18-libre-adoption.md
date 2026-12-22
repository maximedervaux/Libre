# Libre : adoption, plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**But :** Trois nouveautés pour donner envie d'adopter Libre : une présentation au premier lancement, des succès qui débloquent des finitions du livre 3D, et un assistant IA facultatif avec la clé de l'utilisateur, pour des recommandations.

**Architecture :** On garde celle de la v1 (`docs/tech/` la décrit) :
- la logique est faite de fonctions pures, ou de fonctions qui reçoivent une `Db` et l'heure ;
- les écrans appellent et affichent ;
- SQLite est la seule source de vérité.

Les nouveautés s'y ajoutent ainsi :
- une table `settings` (clé/valeur) garde les préférences de l'appareil ; elles restent hors de la sauvegarde ;
- les succès sont *calculés* à partir des données, jamais stockés ;
- la clé d'IA est rangée dans `expo-secure-store`.

**Stack :** celle de la v1, plus `expo-secure-store` et `@anthropic-ai/sdk`.

**Spec :** `docs/spec.md`, sections 8, 10, 11 et 12, et les Principes.

## Global Constraints

- Node 26 et Expo SDK 58. Chaque commande commence par `export PATH=$HOME/.nvm/versions/node/v26.15.0/bin:$PATH`. Tout se teste dans Expo Go, avec `npx expo start --go`.
- Versions stables seulement. Les paquets Expo s'installent avec `npx expo install`.
- Dépendances permises, et seulement elles :
  - `expo-secure-store` (Task 23) ;
  - `@anthropic-ai/sdk` (Task 23), à condition de vérifier qu'il tourne dans Expo Go.
  - OpenAI et Gemini passent par `fetch`, avec le helper existant `src/shared/request.ts` s'il convient.
- Aucun compte, aucun serveur à nous, aucun suivi.
  - Sans clé d'IA, seuls les ISBN sortent du téléphone, vers Open Library puis la BnF.
  - Avec une clé, la liste des livres part, seulement sur demande explicite, vers le fournisseur choisi. Elle contient titre, auteur, genre, statut, rangs et minutes lues. Jamais les notes.
- La clé d'IA n'apparaît jamais :
  - dans SQLite, la sauvegarde, les journaux ou les messages d'erreur ;
  - à l'écran en entier : seulement ses 4 derniers caractères.
- TypeScript strict : `any`, `as` et `!` sont interdits hors des tests, `as const` est permis. Toute réponse réseau est validée avant d'être typée.
- Un fichier par responsabilité, moins de 150 lignes. Code en anglais, interface en français. Les textes de la spec (sections 10 à 12) sont repris **mot pour mot**.
- Charte v1 :
  - papier, encre, empattements, touches de pêche, lavande, beurre et sauge, une ou deux couleurs par écran ;
  - contraste du texte d'au moins 4,5:1, cibles de 44 pt, police du système respectée ;
  - animations sur le fil UI, fondu de 200 ms en mouvement réduit.
- Aucune nouvelle colonne ni table dans la sauvegarde : le format reste celui de la v1.
- Lire les API dans `node_modules` ou dans la doc à jour, jamais de mémoire.

## Review Focus

1. **Premier lancement d'une app déjà remplie.** Une mise à jour ne doit pas célébrer neuf succès en neuf feuilles : une seule feuille les liste. La présentation s'affiche aussi une fois. (Tasks 20 et 21)
2. **Import d'une sauvegarde.** Les succès qu'elle contient ne sont pas célébrés à nouveau. Une finition choisie qui n'est plus débloquée après l'import revient au défaut, sans erreur. (Tasks 21 et 22)
3. **Clé d'IA.** Une clé invalide, une clé révoquée après vérification, le mode avion, un quota atteint ou une réponse JSON tronquée donnent un message clair en français, sans plantage et sans que la clé s'affiche. (Tasks 23 et 24)
4. **Recommandations.** L'IA propose un livre déjà présent dans la bibliothèque, ou renvoie quatre ou six livres au lieu de cinq. On filtre les livres déjà présents (titre normalisé, avec `normalizeText`). On accepte de 1 à 5 livres, et on dit « réponse illisible » si aucun n'est valide. (Task 24)
5. **Oiseau de nuit.** `readings.createdAt` est en UTC. L'heure se lit en heure locale. Un temps ajouté à 23 h 30 heure de Paris, soit 22 h 30 UTC, compte. (Task 21)

## Structure des fichiers

```
src/shared/      settings.ts (+test)               table settings, getSetting/setSetting
src/onboarding/  pages.ts  Onboarding.tsx           présentation (route src/app/bienvenue.tsx)
src/achievements/ catalog.ts  compute.ts (+test)  celebrate.ts (+test)  AchievementSheet.tsx  AchievementList.tsx
src/book3d/      finish.ts (+test)                  tranches et rubans ; Book3D/BookFace les lisent
src/profile/     FinishPicker.tsx
src/ai/          providers.ts  keyStore.ts  anthropic.ts  openai.ts  gemini.ts  models.ts (+test)
                 recommend.ts (+test)  prompt.ts (+test)  AiSection.tsx
src/app/         bienvenue.tsx  recommandations.tsx
```

Les noms peuvent changer si le code existant l'impose : le rapport le dit.

---

### Task 20: Réglages et présentation du premier lancement

**Files:**
- Create: `src/shared/settings.ts`, `src/shared/settings.test.ts`, `src/onboarding/pages.ts`, `src/onboarding/Onboarding.tsx`, `src/app/bienvenue.tsx`
- Modify: `src/shared/db.ts`, `src/app/_layout.tsx`, `src/app/(tabs)/profil.tsx`

**Interfaces:**
- Produces:
  - `type SettingKey = 'onboarded' | 'celebrated' | 'finishEdge' | 'finishRibbon' | 'aiProvider' | 'aiModel'`
  - `getSetting(db: Db, key: SettingKey): Promise<string | null>`
  - `setSetting(db: Db, key: SettingKey, value: string | null): Promise<void>` (`null` supprime la clé)

- [ ] **Step 1: Table et helpers testés.** Ajouter `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)` au schéma. Tests :
  - lire une clé absente donne `null` ;
  - écrire puis lire donne la valeur ;
  - réécrire remplace la valeur ;
  - `null` supprime ;
  - `createBackup` ne contient pas `settings` ;
  - un import (`restoreBackup`) ne touche pas `settings`.
- [ ] **Step 2: Présentation.**
  - Les quatre pages sont reprises mot pour mot de la spec (section 10), dans `pages.ts`.
  - Elles s'affichent dans un défilement horizontal paginé, avec des points de page (réutiliser `CarouselDots` s'il convient) et « Passer ».
  - Sur la dernière page : « Scanner mon premier livre » (vers `/scan`) et « Plus tard » (vers l'accueil). Les deux écrivent `onboarded = '1'`.
  - Une touche de couleur par page : un fond `Card` d'un accent, en rotation.
  - Lecteur d'écran : chaque page est lisible et « Passer » est atteignable.
- [ ] **Step 3: Ouverture au premier lancement.** Dans `_layout.tsx`, après la migration, rediriger vers `/bienvenue` si `onboarded` est absent. Il ne doit y avoir ni flash de l'accueil, ni retour arrière qui ramène à la présentation : utiliser `router.replace`, ou `Redirect` d'Expo Router. Sur Android, le bouton retour pendant la présentation quitte l'app comme depuis l'accueil.
- [ ] **Step 4: Profil.** Ajouter le lien « Revoir la présentation » en bas du Profil.
- [ ] **Step 5: Vérifier.**
  - Tests ciblés, puis CHECK + BUNDLE.
  - Sur un émulateur Android jetable : premier lancement → présentation ; « Plus tard » → accueil ; relance → pas de présentation ; Profil → « Revoir » → présentation.
  - Police à 200 % : rien n'est coupé.
- [ ] **Step 6: Commit** `feat: présentation au premier lancement`.

### Task 21: Succès calculés et célébration

**Files:**
- Create: `src/achievements/catalog.ts`, `src/achievements/compute.ts` (+test), `src/achievements/celebrate.ts` (+test), `src/achievements/AchievementSheet.tsx`, `src/achievements/AchievementList.tsx`
- Modify: `src/app/(tabs)/index.tsx`, `src/app/(tabs)/profil.tsx`, `src/backup/BackupSection.tsx` (après import)

**Interfaces:**
- Consumes: `getSetting` / `setSetting` (Task 20).
- Produces:
  - `type Reward = { kind: 'ribbon' | 'edge'; id: RibbonId | EdgeId }` (les ids viennent de la Task 22 ; les définir ici dans `catalog.ts` et les réexporter si plus simple) ;
  - `type Achievement = { id: AchievementId; name: string; condition: string; line: string; reward: Reward }` : neuf entrées, textes mot pour mot de la table de la spec, section 11 ;
  - `computeUnlocked(db: Db, now: Date): Promise<Set<AchievementId>>` ;
  - `newlyUnlocked(db, now): Promise<Achievement[]>` : débloqués moins `celebrated` ;
  - `markCelebrated(db, ids)` ;
  - `markAllCelebrated(db, now)`.

- [ ] **Step 1: Tests de `computeUnlocked`, avec le vrai SQL.** Un test au moins par succès, à la limite :
  - 9 notes non, 10 oui ;
  - 6 jours d'affilée non, 7 oui, y compris à cheval sur un mois et sur le changement d'heure ;
  - ISBN `9782…` et `97910…` oui, `9791…` hors `97910` non ;
  - « classer trois livres » : `overallRank` non nul pour 3 livres ;
  - « Oiseau de nuit » : `createdAt` UTC lu en heure locale (Review Focus 5). Les bornes sont 23 h 00 inclus et 4 h 00 exclu ;
  - « Cent heures » : 6 000 minutes ou plus.
- [ ] **Step 2: Implémenter**, avec des requêtes bornées : des `COUNT` et des `EXISTS`, plus une seule lecture des dates distinctes pour la série de jours.
- [ ] **Step 3: Célébration.**
  - Au focus de l'Accueil, si `newlyUnlocked` n'est pas vide, une feuille (`AchievementSheet`) les montre tous : nom, phrase, récompense.
  - « Essayer » applique la récompense du premier (Task 22 ; d'ici là, le bouton marque seulement comme célébré). « Plus tard » ferme. Les deux appellent `markCelebrated`.
  - Elle n'apparaît pas pendant un import (`useTabLock`), ni par-dessus une autre feuille.
  - Après un import réussi, appeler `markAllCelebrated`.
  - La feuille est en accent beurre et lisible au lecteur d'écran.
- [ ] **Step 4: Profil.** Une section « Succès » avec « N sur 9 » et une grille ou une liste des neuf. Débloqué : nom et phrase. Verrouillé : nom et condition, en `muted`, et un libellé lecteur d'écran « verrouillé ».
- [ ] **Step 5: Vérifier.**
  - CHECK + BUNDLE.
  - Sur Android : ajouter un premier livre → feuille « Première page » une seule fois ; base remplie de 110 livres → une seule feuille avec plusieurs succès ; import → aucune feuille.
- [ ] **Step 6: Commit** `feat: succès`.

### Task 22: Finitions du livre 3D

**Files:**
- Create: `src/book3d/finish.ts` (+test), `src/profile/FinishPicker.tsx`
- Modify: `src/book3d/Book3D.tsx`, `src/book3d/BookFace.tsx`, `src/achievements/AchievementSheet.tsx` (« Essayer »), `src/app/(tabs)/profil.tsx`

**Interfaces:**
- Produces:
  - `type EdgeId = 'paper' | 'marbled' | 'blue' | 'black' | 'gilded'` ;
  - `type RibbonId = 'none' | 'red' | 'tricolor' | 'night' | 'sage' | 'gold'` ;
  - `chosenFinish(db, unlocked): Promise<{ edge: EdgeId; ribbon: RibbonId }>` : une finition choisie mais non débloquée revient au défaut, `paper` et `none` ;
  - `setFinish(db, part, id)` ;
  - `Book3D` reçoit `finish?: { edge: EdgeId; ribbon: RibbonId }`.

- [ ] **Step 1: Tests de `chosenFinish`** : défaut, choix débloqué, choix verrouillé ramené au défaut (Review Focus 2), valeur inconnue en base ramenée au défaut.
- [ ] **Step 2: Rendu.** Les tranches ont des couleurs sobres, fidèles au livre ancien :
  - `paper` : l'actuel `#EFE6D2` ;
  - `marbled` : rouge avec mouchetures, en quelques `View` points, sans image ;
  - `blue` et `black` ;
  - `gilded` : or chaud avec un léger dégradé `experimental_backgroundImage`.

  Le ruban est une bande étroite qui dépasse du bas du livre, côté pages. Le tricolore est fait de 3 bandes. Le ruban suit la rotation du livre : c'est une face de plus, ou un enfant d'une face existante. Il ne faut pas casser l'astuce iOS/Android de l'aplatissement (voir `docs/tech/ui.md`).

  Toutes les vues `Book3D` lisent la finition : un petit contexte ou un hook `useFinish()`, rechargé au focus, sans relire SQLite à chaque livre.
- [ ] **Step 3: Profil.** Une section « Finitions » : un aperçu `Book3D` du livre en cours le plus récent, ou d'un livre factice « Libre » ; deux rangées de pastilles « Tranche » et « Ruban » ; les verrouillées désactivées, avec un libellé « débloquée par … ».
- [ ] **Step 4: « Essayer »** dans la feuille de célébration applique la récompense.
- [ ] **Step 5: Vérifier.**
  - CHECK + BUNDLE.
  - Sur Android : chaque tranche et le ruban tricolore en capture, de face et tourné ; finition appliquée sur la fiche, l'accueil et l'aperçu.
  - Fluidité : le carrousel ne doit pas ralentir. Mesurer comme en Task 18.
- [ ] **Step 6: Commit** `feat: finitions du livre 3D`.

### Task 23: Clé d'IA et choix du modèle

**Files:**
- Create: `src/ai/providers.ts`, `src/ai/keyStore.ts`, `src/ai/anthropic.ts`, `src/ai/openai.ts`, `src/ai/gemini.ts`, `src/ai/models.ts` (+test), `src/ai/AiSection.tsx`
- Modify: `src/app/(tabs)/profil.tsx`, `package.json` (via `npx expo install expo-secure-store`, puis `npm install @anthropic-ai/sdk`)

**Interfaces:**
- Produces:
  - `type ProviderId = 'anthropic' | 'gemini' | 'openai'` ;
  - `type AiError = 'badKey' | 'quota' | 'offline' | 'unreadable' | 'refused'` ;
  - `type AiResult<T> = { ok: true; value: T } | { ok: false; error: AiError }` ;
  - `listModels(provider, key): Promise<AiResult<string[]>>` ;
  - `defaultModel(provider, ids: string[]): string | null` ;
  - `saveKey(provider, key)`, `readKey(): Promise<{ provider; key } | null>`, `deleteKey()` (SecureStore pour la clé, `settings` pour le fournisseur et le modèle) ;
  - `aiMessage(error: AiError): string` : les messages en français.

- [ ] **Step 1: Tests de `defaultModel` et des lecteurs de réponse.**
  - Anthropic : `claude-opus-5-5` s'il est dans la liste, sinon le premier `claude-opus-*`, sinon le premier.
  - OpenAI :
    - on garde les ids `gpt-*` qui ne contiennent ni `audio`, ni `realtime`, ni `transcribe`, ni `tts`, ni `image`, ni `search` ;
    - on prend le plus grand `created` ;
    - la liste montrée est filtrée de même et triée du plus récent au plus ancien.
  - Gemini :
    - on garde les modèles dont `supportedGenerationMethods` contient `generateContent` et dont le nom contient `gemini` ;
    - on exclut `embedding`, `image`, `tts` et `live` ;
    - l'id est le `name` sans le préfixe `models/` ;
    - on prend le premier contenant `pro`, sinon le premier.
  - Statut 401 ou 403 → `badKey` ; 429 → `quota` ; échec réseau → `offline` ; JSON inattendu → `unreadable`.
- [ ] **Step 2: Clients.**
  - **Anthropic** passe par le SDK officiel `@anthropic-ai/sdk`.
    - Lire la doc du SDK dans `node_modules/@anthropic-ai/sdk` et ces fichiers de référence : `/private/tmp/claude-501/bundled-skills/2.1.351/72d3ac64635c71315aeab8b26872aba7/claude-api/typescript/claude-api/README.md` et `tool-use.md` (section Structured Outputs).
    - Client : `new Anthropic({ apiKey, dangerouslyAllowBrowser: true })`. L'option est voulue : c'est la clé de l'utilisateur, sur son propre téléphone. Le dire en commentaire.
    - Modèles : `client.models.list()`. Erreurs : les classes typées du SDK (`Anthropic.AuthenticationError`, `RateLimitError`, `APIConnectionError`), jamais l'analyse du texte d'erreur.
    - Si le SDK ne tourne pas dans Expo Go, s'arrêter et rendre compte (BLOCKED), avec l'erreur exacte.
  - **OpenAI** : `GET https://api.openai.com/v1/models`, en-tête `Authorization: Bearer <clé>`.
  - **Gemini** : `GET https://generativelanguage.googleapis.com/v1beta/models`, en-tête `x-goog-api-key: <clé>`, jamais dans l'URL.
  - Délai de 20 s.
- [ ] **Step 3: Section Profil « Assistant IA ».**
  - Le titre affiche aussi « facultatif ».
  - Choix du fournisseur : des pastilles Anthropic, Google Gemini et OpenAI.
  - Champ de clé : `secureTextEntry`, sans correction automatique ni remplissage auto. Puis « Vérifier ».
  - Une fois la clé vérifiée et enregistrée, le champ laisse la place à « Clé •••• 1234 », au modèle choisi (un sélecteur simple, qui liste les modèles), puis à « Supprimer la clé » après confirmation.
  - Le texte de la spec, section 12, est repris mot pour mot.
  - La clé n'est enregistrée qu'après une vérification réussie.
  - Hors réseau, pendant la vérification : message « offline », et rien n'est enregistré.
- [ ] **Step 4: Vérifier.**
  - CHECK + BUNDLE.
  - Sur Android, sans vraie clé : une clé fausse pour chaque fournisseur → « clé refusée » ; mode avion → « pas de réseau ».
  - Rechercher la clé de test dans `adb logcat` et dans la base SQLite de l'émulateur : elle ne doit apparaître nulle part. Utiliser une clé factice reconnaissable.
- [ ] **Step 5: Commit** `feat: clé d'IA dans le Profil`.

### Task 24: « Que lire ensuite ? »

**Files:**
- Create: `src/ai/prompt.ts` (+test), `src/ai/recommend.ts` (+test), `src/app/recommandations.tsx`
- Modify: `src/ai/anthropic.ts`, `src/ai/openai.ts`, `src/ai/gemini.ts` (ajout de `ask`), `src/app/(tabs)/index.tsx`, `src/ai/AiSection.tsx`, `src/app/nouveau.tsx` (préremplissage)

**Interfaces:**
- Produces:
  - `type Suggestion = { title: string; author: string; why: string }` ;
  - `libraryDigest(db): Promise<DigestBook[]>` : titre, auteur, genre, statut, `overallRank`, minutes. **Jamais les notes.** Au plus les 200 livres les plus récents, pour borner la taille.
  - `buildPrompt(digest, exclude: string[]): { system: string; user: string }` ;
  - `parseSuggestions(raw: unknown, library): Suggestion[]` : valide, filtre les livres déjà présents (titre et auteur normalisés), garde au plus 5 livres ;
  - `recommend(db, exclude): Promise<AiResult<Suggestion[]>>`.

- [ ] **Step 1: Tests.**
  - `buildPrompt` contient les titres. Il ne contient pas de texte de note : poser une note piège en base et vérifier qu'elle est absente.
  - `parseSuggestions` : 6 livres → 5 ; un livre déjà présent avec d'autres accents ou casses → filtré ; un champ manquant → l'entrée est écartée ; aucune entrée valide → `unreadable`.
- [ ] **Step 2: Sortie structurée, par fournisseur.** Le schéma JSON est `{ suggestions: [{ title, author, why }] }`, avec tous les champs requis et `additionalProperties: false`.
  - **Anthropic** (SDK) :
    - `model` : le modèle choisi ;
    - `max_tokens: 16000` ;
    - `output_config: { effort: 'low', format: { type: 'json_schema', schema } }` ;
    - fallbacks côté serveur sur l'endpoint beta : `betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default'`, avec `client.beta.messages.create`. Vérifier les types dans le SDK installé. Si le modèle choisi n'est pas un modèle 5.x qui les accepte, envoyer sans fallbacks. Le rapport le dit.
    - Vérifier `stop_reason` avant de lire le contenu : `refusal` → `refused`, `max_tokens` → `unreadable`. Lire le bloc `text` et le passer à `JSON.parse`.
    - Le prompt système demande des livres en français : traductions disponibles, ou VO si pertinent. Il demande aussi des livres qui existent vraiment et pas déjà présents. Il fixe le ton : une phrase par livre, en vouvoyant.
  - **OpenAI** : `POST https://api.openai.com/v1/responses`, avec `{ model, input, text: { format: { type: 'json_schema', name: 'suggestions', schema, strict: true } } }`. Lire `output_text`, ou le contenu `output_text` du message.
  - **Gemini** : `POST …/v1beta/models/{model}:generateContent`, avec `generationConfig: { responseMimeType: 'application/json', responseJsonSchema: schema }`. Lire `candidates[0].content.parts[0].text`.
  - Vérifier ces formes dans la doc officielle à jour avant de coder. Délai de 60 s.
- [ ] **Step 3: Écran `/recommandations` « Que lire ensuite ? ».**
  - Il comporte : une phrase d'intro, « Me proposer des livres », un indicateur pendant l'appel (annulable si l'écran est quitté), puis cinq cartes (titre, auteur, pourquoi, « Ajouter à lire ») et « D'autres idées ».
  - « Ajouter à lire » ouvre `/nouveau?title=…&author=…&status=toRead`, sans ISBN. Lire `nouveau.tsx` et ajouter le préremplissage de saisie manuelle s'il manque.
  - « D'autres idées » exclut tout ce qui a été proposé pendant la visite.
  - Les erreurs s'affichent avec `aiMessage`, plus « Réessayer ».
  - Moins de 3 livres : un message qui l'explique, et pas de bouton.
- [ ] **Step 4: Points d'entrée.**
  - Sur l'Accueil, une carte discrète « Que lire ensuite ? », seulement avec une clé et au moins 3 livres. Une couleur au plus : une carte unie si l'écran en a déjà deux.
  - Dans le Profil, un lien sous la section IA.
- [ ] **Step 5: Vérifier.**
  - CHECK + BUNDLE.
  - Sur Android, avec des réponses simulées (un `fetch` ou un client injecté en test), et sans vraie clé : affichage des cinq cartes, « Ajouter à lire » préremplit `/nouveau`, « D'autres idées », chaque erreur.
  - Un essai réel ne se fait que si l'utilisateur fournit une clé. Sinon, le dire dans le rapport.
- [ ] **Step 6: Commit** `feat: recommandations par l'IA`.

---

## Retours de Maxime du 20/12/2026

Tasks 25 à 27. La spec a été mise à jour (sections 8, 10, 11, hors périmètre). L'IA est retirée de la v1 : son code reste sur la branche `ia` (au commit `fbf3415`).

### Task 25: Retirer l'IA de la v1

**Files:** Delete `src/ai/`, `src/app/recommandations.tsx` ; Modify `src/app/(tabs)/{index,profil}.tsx`, `src/app/nouveau.tsx` (préremplissage `titre`/`auteur`, s'il ne sert plus qu'à l'IA), `app.json` (plugin `expo-secure-store`), `package.json`, `docs/tech/*`

- [x] Plus aucune trace de l'IA dans l'app : carte de l'Accueil, section du Profil, écran, route. Chercher `ai/`, `recommand`, `IA` dans tout `src/`.
- [x] Désinstaller `@anthropic-ai/sdk` et `expo-secure-store` s'ils ne servent plus qu'à l'IA (vérifier avec une recherche). Retirer le plugin de `app.json`.
- [x] Réglages : si `settings` gardait le fournisseur ou le modèle, ne plus les lire ni les écrire. Pas de migration : une ligne orpheline est sans effet.
- [x] Doc technique : retirer l'IA de `README.md` (règle d'or 4 : seul l'ISBN quitte le téléphone), `architecture.md`, `donnees.md`, `flux.md`, `reseau-et-vie-privee.md`, `tests.md`.
- [x] CHECK + BUNDLE. Commit `chore: IA retirée de la v1, gardée sur la branche ia`.

### Task 26: Profil allégé, écrans Succès et Finitions

**Files:** Create `src/app/succes.tsx`, `src/app/finitions.tsx`, `src/achievements/AchievementPreview.tsx`, `src/profile/FinishPreview.tsx` ; Modify `src/app/(tabs)/profil.tsx`, `src/app/_layout.tsx` (deux écrans de pile), `src/achievements/{AchievementList,catalog}.ts(x)` ; Test `src/achievements/preview.test.ts`

**Interfaces:**
- `previewAchievements(unlocked): { count: number; total: number; shown: Achievement[]; next: Achievement | null }` : pure, testée. `shown` : les trois derniers débloqués dans l'ordre du tableau ; `next` : le premier verrouillé, seulement si aucun n'est débloqué.

- [ ] Tests d'abord : 0 débloqué → `shown` vide, `next` = Première page ; 2 → les deux ; 5 → les trois derniers du tableau ; 9 → les trois derniers, `next` nul.
- [ ] Profil, section « Succès » : « 4 sur 9 », barre de progression (accent, contraste du texte respecté), les succès de `shown` (nom et phrase) ou `next` en grisé, puis « Tout voir » → `/succes`.
- [ ] Écran `/succes` : la liste complète de `AchievementList`, chaque succès débloqué avec sa récompense (« Ruban rouge »).
- [ ] Profil, section « Finitions » : petit livre 3D avec la finition actuelle, et « Personnaliser » → `/finitions`. Écran `/finitions` : le `FinishPicker` actuel, aperçu plus grand.
- [ ] Le choix fait sur `/finitions` se voit au retour sur le Profil ; un succès gagné ailleurs met à jour l'aperçu (`useFocusEffect`, comme aujourd'hui).
- [ ] CHECK + BUNDLE, puis sur Android : Profil à 0, 4 et 9 succès ; police à 200 % ; lecteur d'écran sur la barre de progression (« 4 succès sur 9 »).
- [ ] Commit `feat: profil allégé, écrans Succès et Finitions`.

### Task 27: Une présentation qui claque

**Files:** Modify `src/onboarding/{Onboarding,OnboardingPage,pages}.ts(x)` ; Create `src/onboarding/demos/{Arrive,Scan,Timer,Unlock,Close}.tsx` et un `src/onboarding/OnboardingBook.tsx` ; peut-être `src/book3d/Book3D.tsx` (finition passée en propriété, sans toucher au choix enregistré)

- [ ] Cinq pages plein écran, textes mot pour mot de la spec (section 10), fond de couleur pleine, titre XXL (`adjustsFontSizeToFit`, tient en une ou deux lignes à 200 %).
- [ ] Un seul livre 3D « Libre » partagé par les pages, piloté par la position du défilement (`scroll` déjà en valeur partagée) : chaque démo est une animation Reanimated, hors du fil JS, lancée quand sa page devient la page courante et rejouée au retour.
- [ ] Démos : 1 arrivée en tournant puis ouverture ; 2 cadre de scan sur un faux code-barres, puis le livre surgit ; 3 rotation lente et minuteur qui défile (00:00 → 25:00) ; 4 feuille de succès miniature « Première page », puis ruban rouge et tranche dorée sur le livre (aperçu local : le choix réel des finitions n'est pas modifié) ; 5 le livre se referme et se pose.
- [ ] Animations réduites : état final de chaque page, en fondu. Lecteur d'écran : titre et ligne lus, démos masquées (`accessibilityElementsHidden`, `importantForAccessibility="no-hide-descendants"`).
- [ ] 60 images par seconde sur l'émulateur Android ; pas de saut quand « Passer » disparaît.
- [ ] CHECK + BUNDLE, puis sur Android : premier lancement, « Passer », retour arrière sur une page, animations réduites, police à 200 %, « Revoir la présentation ».
- [ ] Commit `feat: présentation plein écran animée`.
