# Réseau et vie privée

Principe de la spec : aucun compte, aucun serveur à nous, aucune pub, aucun suivi. Sans clé d'IA, seule la recherche d'un livre et de sa couverture utilise internet, et seul l'ISBN est envoyé. Avec une clé, la liste des livres (jamais les notes) part chez le fournisseur choisi, seulement sur demande explicite (« Me proposer des livres », « D'autres idées »).

## Toutes les requêtes sortantes

Il n'y en a pas d'autres dans `src/` : `fetch` n'est appelé que dans [request.ts](../../src/shared/request.ts) et [fetchJson.ts](../../src/ai/fetchJson.ts), le SDK d'Anthropic que dans [anthropic.ts](../../src/ai/anthropic.ts), les téléchargements que dans [covers.ts](../../src/books/covers.ts), et `<Image>` ne reçoit une adresse web que dans `nouveau.tsx` et `BookStage.tsx`.

| # | Méthode | Adresse exacte | Délai | Appelé par | Envoie |
|---|---|---|---|---|---|
| 1 | GET | `https://openlibrary.org/api/books?bibkeys=ISBN:<isbn>&format=json&jscmd=data` | 10 s (défaut de `request`) | `lookupIsbn` ← `lookupBook` | l'ISBN |
| 2 | GET | `https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&recordSchema=unimarcXchange&query=<bib.isbn adj "<isbn>" encodé>` | 20 s (`BNF_TIMEOUT_MS`) | `lookupBnf` ← `lookupBook`, `bnfCover` | l'ISBN |
| 3 | HEAD | `https://covers.openlibrary.org/b/isbn/<isbn>-L.jpg?default=false` | 10 s | `findCover` (`/nouveau`) | l'ISBN |
| 4 | HEAD | `https://catalogue.bnf.fr/couverture?&appName=NE&idArk=<ark>&couverture=1` | 20 s | `findCover` | l'identifiant ARK tiré de la notice BnF de cet ISBN |
| 5 | GET (téléchargement) | adresse 3 ou 4 | aucun délai fixé dans le code | `File.downloadFileAsync` dans `ensureCover`, `reloadCovers` | idem 3 ou 4 |
| 6 | GET (affichage) | adresse 3, ou l'adresse trouvée par `findCover` | celui du composant `Image` | `Book3D`, `Halo` dans `/nouveau` et sur la fiche tant que la couverture n'est pas enregistrée | idem 3 ou 4 |
| 7 | GET | `https://api.anthropic.com/v1/models` (SDK `@anthropic-ai/sdk`, `models.list`) | 20 s, sans nouvel essai | `listAnthropicModels` ← `listModels` (« Vérifier », « Modèle : … ») | la clé d'IA de l'utilisateur, en en-tête |
| 8 | GET | `https://api.openai.com/v1/models` | 20 s | `listOpenAiModels` via `fetchJson` | la clé, en `Authorization: Bearer` |
| 9 | GET | `https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000` | 20 s | `listGeminiModels` via `fetchJson` | la clé, en `x-goog-api-key`, jamais dans l'adresse |
| 10 | POST | `https://api.anthropic.com/v1/messages` (SDK, `beta.messages.create`) | 60 s, sans nouvel essai | `askAnthropic` ← `recommend` (« Me proposer des livres », « D'autres idées ») | la clé, et le résumé de la bibliothèque (`libraryDigest`) |
| 11 | POST | `https://api.openai.com/v1/responses` | 60 s | `askOpenAi` via `postJson` | idem |
| 12 | POST | `https://generativelanguage.googleapis.com/v1beta/models/<modèle>:generateContent` | 60 s | `askGemini` via `postJson` | idem, clé en `x-goog-api-key` |

Détails :
- `isbn` est toujours un ISBN-13 normalisé (`normalizeIsbn`), sans tiret.
- `request` ne rejette jamais : hors ligne, statut d'erreur, réponse illisible ou délai dépassé donnent `null`, traduit en `unavailable`. Le délai couvre la requête et la lecture de la réponse (un seul `AbortController`).
- Requêtes 1 à 6 : aucun en-tête n'est ajouté, ni clé, ni identifiant, ni cookie. Les requêtes 7 à 12 portent la clé de l'utilisateur (voir plus bas). OpenAI et Gemini (8, 9, 11, 12) ne reçoivent que la clé et `Content-Type` en plus des en-têtes du système. Le SDK d'Anthropic (7, 10) ajoute les siens : `User-Agent`, `anthropic-version`, `anthropic-dangerous-direct-browser-access: true` (dû à `dangerouslyAllowBrowser`) et les en-têtes `X-Stainless-*` (langage, version du SDK, système, architecture, moteur JavaScript et sa version, nombre d'essais, délai). Aucun ne dit qui est l'utilisateur, mais ils décrivent le téléphone. Le système envoie ses en-têtes par défaut ; le serveur voit l'adresse IP du téléphone, comme pour toute requête.
- Les requêtes 3 et 4 en `HEAD` vérifient seulement le `content-type` (`image/…`) : les deux sites répondent une erreur quand l'image manque (`?default=false` chez Open Library, 500 à la BnF).
- Les téléchargements (5) ne passent pas par `request` : un statut d'erreur rejette, le fichier partiel est effacé, on passe à la source suivante. 403 et 429 sont reconnus comme un refus (`isRefusal`).
- Aucun écran n'attend le réseau pour s'afficher : le formulaire, la fiche et le livre 3D s'affichent d'abord, les réponses complètent ensuite.

Ajouter une requête de recherche : passer par `request` avec un délai explicite, n'envoyer que l'ISBN, valider la réponse avant de la typer (`isRecord`, `typeof`), mettre à jour ce tableau et la spec.

## Clé d'IA (spec, section 12)

Les requêtes 7 à 9 ne partent que si l'utilisateur a collé sa propre clé et touché « Vérifier » ou « Modèle : … ». Elles ne portent que la clé.
Les requêtes 10 à 12 ne partent que sur « Me proposer des livres » ou « D'autres idées », dans `/recommandations`. Elles portent les 200 livres les plus récents : titre, auteur, genre, statut, `overallRank` et minutes lues ([prompt.ts](../../src/ai/prompt.ts), colonnes nommées une à une). Jamais les notes : un test pose une note piège et vérifie qu'elle n'est pas dans le prompt.
- Sortie structurée, même schéma pour les trois (`SUGGESTIONS_SCHEMA`, [schema.ts](../../src/ai/schema.ts)). Anthropic : `max_tokens: 16000`, `output_config: { format }`, plus `effort: 'low'` seulement pour les modèles qui l'acceptent (`acceptsEffort` : `claude-opus-5*`, `claude-sonnet-5*`, `claude-haiku-5*`, `claude-fable-5*`, `claude-opus-4-8*`, `claude-opus-4-7*`, `claude-opus-4-6*`, `claude-sonnet-4-6*`) ; `betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default'` seulement pour les modèles `claude-opus-5*`, `claude-sonnet-5-5*`, `claude-fable-5*` (`acceptsFallbacks`). OpenAI : `text.format` `json_schema`, `strict: true`, et `store: false` : la réponse n'est pas gardée chez OpenAI pour être relue plus tard (par défaut, elle l'est ; durée selon les règles d'OpenAI, non vérifiée ici). OpenAI garde quand même ses journaux d'abus selon ses propres règles. Modèle par défaut : le `gpt-*` le plus récent sans `pro`, `codex`, `deep-research`, `chat-latest`, `nano` ni `mini` (`defaultOpenAiModel`), sinon le plus récent ; ceux-là restent au choix. Gemini : `responseMimeType: 'application/json'`, `responseJsonSchema`. Gemini, offre gratuite : Google peut se servir des demandes pour améliorer ses produits. L'app n'y peut rien : cela dépend du compte et de l'offre de la clé, pas de la requête.
- Refus : `stop_reason: 'refusal'` (Anthropic), contenu `refusal` (OpenAI), `promptFeedback.blockReason` ou `finishReason` de sécurité (Gemini) → `refused`. Réponse coupée ou JSON invalide → `unreadable`.
- `parseSuggestions` garde 1 à 5 livres valides, sans ceux de la bibliothèque ni ceux déjà proposés (titre et auteur passés par `normalizeText`), sans doublon. Aucun → `unreadable`.
- Quitter l'écran pendant l'appel l'annule (`AbortSignal`).
- La clé vit dans `expo-secure-store` (`libre.aiKey`, `WHEN_UNLOCKED_THIS_DEVICE_ONLY`) ; fournisseur et modèle dans `settings` (`aiProvider`, `aiModel`), hors sauvegarde. Enregistrée seulement après une vérification réussie. iOS : un élément du Keychain survit à la désinstallation de l'app ; la clé reste donc sur le téléphone tant qu'on ne touche pas « Supprimer la clé ». [keyStore.ts](../../src/ai/keyStore.ts).
- Les erreurs deviennent un `AiError` (`badKey`, `quota`, `offline`, `tooSlow`, `unreadable`, `refused`), puis un message fixe (`aiMessage`). Le texte d'erreur des fournisseurs n'est jamais lu ni montré : OpenAI y recopie une partie de la clé.
- **Ne jamais lire le texte d'une erreur** : on traduit des classes (SDK) ou des statuts, jamais un message. Voir [conventions.md](conventions.md).
- Anthropic : classes d'erreur typées du SDK (401, 403 → `badKey` ; 429, 402 → `quota` ; délai dépassé (`APIConnectionTimeoutError`, testé avant sa classe mère) → `tooSlow` ; connexion → `offline`). Client créé avec `dangerouslyAllowBrowser: true` (clé de l'utilisateur, sur son téléphone), `maxRetries: 0`, `logLevel: 'off'`. Importé depuis `@anthropic-ai/sdk/index.js` (la version CommonJS), pas depuis `@anthropic-ai/sdk` : sous Metro, donc dans Expo Go, la version ESM casse (imports circulaires, « Cannot read property 'BetaToolRunner' of undefined »). Les types, eux, viennent des chemins `…/resources/beta/messages/messages` (import de type, effacé à la compilation).
- `dangerouslyAllowBrowser: true` : le SDK refuse de tourner hors d'un serveur, pour protéger la clé d'une entreprise de ses visiteurs. Ici la clé est celle de l'utilisateur, saisie sur son téléphone, et ne va qu'à Anthropic : le garde-fou n'a pas d'objet. Le commentaire du code dit la même chose.
- `@opentelemetry/api` arrive par transitivité (dépendance du SDK, `package-lock.json`). Aucune configuration : sans fournisseur de traces enregistré, l'API est inerte et n'envoie rien. Ne pas ajouter d'exportateur.
- Anthropic, `beta.messages.create` : la méthode bêta est nécessaire pour `betas` et `fallbacks`. `anthropicParams` n'ajoute `betas: ['server-side-fallback-2026-07-01']` et `fallbacks: 'default'` que si `acceptsFallbacks(model)`  ; `effort: 'low'` seulement si `acceptsEffort(model)`, `format` toujours. Un modèle plus ancien n'a que `format`. Le délai est celui de l'appel (`timeout: 60 000`), `maxRetries: 0`.
- OpenAI et Gemini : 401, 403 → `badKey` ; 429 → `quota` ; échec de `fetch` → `offline`, sauf quand c'est notre propre minuteur qui l'a coupé (`fetchJson`) → `tooSlow` ; l'écran quitté reste `offline` ; JSON inattendu → `unreadable`. Gemini répond 400 à une clé fausse : on lit son code `API_KEY_INVALID` (champ `error.details[].reason`), jamais le message.

## Ce qui ne quitte jamais le téléphone

- La base `libre.db` : livres, genres, états, lectures, notes, repères, classements, minuteur, réglages. Même avec une clé d'IA, **les notes ne partent pas** : `libraryDigest` nomme ses colonnes une à une, et `recommend.test.ts` / `prompt.test.ts` posent une note piège et vérifient qu'elle n'est pas dans la requête.
- La clé d'IA, sauf vers son fournisseur : elle ne va que dans l'en-tête de la requête (`x-api-key` par le SDK, `Authorization`, `x-goog-api-key`), jamais dans une adresse. Elle n'est ni journalisée (`logLevel: 'off'`, aucun `console`), ni copiée dans un message d'erreur (`AiError` → texte fixe), ni dans la sauvegarde, ni affichée en entier (`maskKey`). Elle vit dans le coffre ([donnees.md](donnees.md)).
- Les recommandations affichées : elles ne sont pas enregistrées.
- Les photos de couverture (`makeDraft`, `savePhoto`) : recadrées et enregistrées localement, jamais envoyées.
- La sauvegarde JSON : écrite dans le cache puis donnée à la feuille de partage ou à un dossier choisi. C'est l'utilisateur qui décide où elle va.
- Aucune statistique d'usage, aucun rapport de plantage, aucune bibliothèque d'analyse.

La permission caméra ([app.json](../../app.json)) sert au scan et à la photo ; micro et enregistrement audio sont désactivés (`microphonePermission: false`, `recordAudioAndroid: false`).

## Limites d'Open Library

- Un ISBN inconnu renvoie `{}` avec un statut 200 : `parseLookup` le traite comme `notFound`. Un corps qui n'est pas un objet donne `unavailable`.
- `authors`, `subjects` et `cover` peuvent manquer, `cover` même quand l'image existe : l'image est toujours demandée par ISBN, jamais lue dans la réponse.
- Les sujets sont bruités : `guessGenre` exige un minimum de sujets concordants (spécifiques : au moins 2 et 12 % ; larges : au moins 1 et 10 %) et ne propose rien plutôt que de se tromper.
- Couvertures : refus au-delà d'environ 100 en 5 minutes (commentaire de `PAUSE_MS`). D'où une couverture toutes les 3 s après un import, et l'arrêt sur 403 ou 429.

## Limites de la BnF

- Lente : souvent 2 à 5 s, parfois plus de 10 s. Délai de 20 s.
- Réponse XML UNIMARC lue par expressions régulières ([bnf.ts](../../src/books/bnf.ts)) : titre en 200 `$a`, tome `$h`, partie `$i` ; auteurs en 700/701 (702 si rôle `070`) `$b $a`.
- `notFound` seulement si le catalogue dit `numberOfRecords 0` sans `diagnostics` ; une réponse illisible ou une recherche en échec donnent `unavailable`.
- Le genre n'est jamais pris à la BnF : peu de notices ont des sujets, et celles des livres pour enfants disent « Romans ».
- La notice d'un ISBN est demandée une fois, puis partagée entre recherche, couverture et téléchargement (`bnfRecord`).
- L'adresse d'image (`/couverture?…&appName=NE…`) répond 500 quand il n'y a pas d'image.

## À vérifier avant de publier sur les stores

La publication est hors périmètre v1, mais deux points sont ouverts et le code ne les règle pas :
- **Images de la BnF** : l'app télécharge et affiche les couvertures servies par `catalogue.bnf.fr/couverture`. Vérifier les conditions d'utilisation de ce service et les droits des éditeurs sur ces images avant toute publication ; au besoin, retirer la BnF comme source d'images (requêtes 4, et adresse BnF dans 5 et 6) en gardant la notice.
- **Open Library** : vérifier ses conditions d'usage de l'API et des couvertures pour une app publiée (volume, identification du client).
