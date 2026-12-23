# Interface

## Thème

Source : [src/shared/theme.ts](../../src/shared/theme.ts). Mode clair seulement (`userInterfaceStyle: "light"`).

### `colors`

| Nom | Hex | Usage |
|---|---|---|
| `paper` | `#F7F2E7` | fond de tous les écrans, texte sur encre |
| `ink` | `#1F1B16` | texte, boutons pleins, barre d'onglets |
| `muted` | `#6B6257` | texte secondaire (`Muted`, `Label`) sur le papier |
| `rule` | `#D9D0BF` | filets, bords de cartes et de pastilles |
| `danger` | `#8C2F1B` | actions destructrices, messages d'erreur |
| `faded` | `#776E65` | barres des autres jours dans `WeekChart` |
| `levels` | `#EBE3D3`, `#F0C48E`, `#E59A58`, `#CC6A2C`, `#9C4116` | vue annuelle, niveaux 0 à 4 |

Couleurs écrites hors du thème : `#EFE6D2` (tranche en papier, `Edge`), les couleurs de finition (voir « Finitions »), `rgba(31, 27, 22, 0.6)` (masque de `CoverCamera`), `rgba(31, 27, 22, 0.4)` (fond de `Sheet`), `rgba(247,242,231,…)` (dégradé du `Halo`, doit finir exactement sur `paper`), `white` (titre du dos).

### `accents` (aplats doux, toujours sous du texte encre)

| Nom | Hex |
|---|---|
| `peach` | `#F6C6A2` |
| `lavender` | `#CEC8EE` |
| `butter` | `#F4DF9C` |
| `sage` | `#C6D7B6` |

`sunset` = `linear-gradient(160deg, lavender 0%, peach 100%)`, utilisé via `experimental_backgroundImage` (cartes « Cette semaine » et « En tout »). Une ou deux couleurs par écran. Sur un aplat, écrire à l'encre : `Muted` et `Label` sont trop pâles, on leur passe `style={{ color: colors.ink }}`.

### Contrastes testés ([theme.test.ts](../../src/shared/theme.test.ts))

- `ink`, `muted`, `danger` sur `paper` : ≥ 4,5:1.
- `ink` sur chaque accent : ≥ 4,5:1.
- `levels` : chaque niveau plus foncé que le précédent, avec un contraste ≥ 1,2:1 entre voisins.
- `faded` sur `lavender` et `peach` : ≥ 3:1 ; `faded` contre `ink` : ≥ 3:1.
- `progressColors` sur `paper` et chaque accent : rempli (`ink`) ≥ 3:1, texte (`ink`) ≥ 4,5:1.

Ajouter une couleur de texte ou un accent : ajouter le test correspondant.

### Polices et espaces

- `fonts.serif` : Georgia sur iOS, `serif` ailleurs. `fonts.mono` : Menlo sur iOS, `monospace` ailleurs. Une seule police chargée, et seulement si on la demande : voir « Police adaptée à la dyslexie ».
- `space` : `s` 8, `m` 16, `l` 32.
- Styles de texte ([Text.tsx](../../src/shared/ui/Text.tsx)) :

| Composant | Police | Taille | Couleur |
|---|---|---|---|
| `Hero` | serif | 64 | ink |
| `Title` | serif | 32 | ink |
| `Body` | serif | 17 / interligne 25 | ink |
| `Muted` | serif | 15 / 22 | muted |
| `Label` | mono | 11, capitales, espacement 1,5 | muted |

Rayons : cartes 20, boutons 22, pastilles 18, barre d'onglets 30. Pas d'ombre portée. Texture de grain : `assets/grain.png` répétée (cartes colorées, halo).

### Police adaptée à la dyslexie

- **Fichiers** : `assets/fonts/OpenDyslexic-Regular.otf` et `-Bold.otf`, copiés sans changement du dossier `compiled/` de [antijingoist/opendyslexic](https://github.com/antijingoist/opendyslexic) (version 0.990, commit `1824da5`, dépôt archivé), avec leur licence SIL OFL 1.1 (`OpenDyslexic-OFL.txt`, aussi dans les métadonnées des polices). Ne pas les modifier : « OpenDyslexic » est un nom réservé.
- **Un contexte** : `TypefaceProvider` ([useTypeface.tsx](../../src/shared/useTypeface.tsx)) donne un `Typeface` ([typeface.ts](../../src/shared/typeface.ts)), `USUAL` ou `DYSLEXIC`. Les styles restent écrits pour la police habituelle ; `dress(typeface, base, style)` les transforme dans `Text.tsx` et `Field`, seuls endroits qui dessinent du texte (`Icon` à part). Avec la police habituelle, `dress` ne touche à rien.
- **Taille** : 85 % de la taille demandée, soit la même hauteur de lettre que Georgia. Les textes restent environ 40 % plus larges (`width`). **Interligne** : au moins 1,82 fois la taille dessinée (`leading`, hauteur propre à la police), sinon les accents seraient rognés.
- **Chiffres** : à la place de la police à chasse fixe, les chiffres tabulaires de la police (`tabular-nums`) ; le minuteur ne bouge pas.
- **Une hauteur ou une largeur calculée** à partir d'un texte passe par `lineOf(typeface, fontSize, lineHeight)` ou `typeface.width` : `rowHeight`, `BookCard`, `YearGrid`, `skipHeight`, `fitText`, rouleaux de `demos/Timer`, « Libre » sur le livre de la présentation (`coverTitle`). Le faire aussi pour un nouveau composant.
- **En-têtes de la pile** : dessinés par le système, donc `headerTitleStyle` dans `_layout.tsx`. Alertes, calendrier et notification gardent la police du système.
- **Lancement** : le fournisseur ne rend rien avant d'avoir lu le réglage et, s'il le faut, chargé la police (3 s au plus, [dyslexicFont.ts](../../src/shared/dyslexicFont.ts)) : pas de texte qui change sous les yeux. Pas de chargement par le plugin `expo-font` : Expo Go ne le connaît pas.

## Composants communs (`src/shared/ui/`)

| Composant | Quand l'utiliser |
|---|---|
| `Screen({ scroll?, belowHeader? })` | racine de chaque écran ; `scroll` pour un contenu qui défile, `belowHeader` pour un écran de pile (l'en-tête couvre le haut). Sans `scroll`, hauteur bornée : une liste à l'intérieur défile. |
| `Hero`, `Title`, `Body`, `Muted`, `Label` | tout texte ; jamais `Text` de React Native directement |
| `Button({ label, onPress, tone?, danger?, disabled?, icon? })` | action avec libellé ; `tone="filled"` pour l'unique action principale de l'écran ; `danger` pour détruire |
| `IconButton({ icon, label, onPress, tone? })` | bouton rond 48 pt sans texte ; `label` obligatoire (lecteur d'écran) ; `bare` pour une petite action répétée dans une liste |
| `Icon` | seul fichier qui connaît Feather ; noms permis : type `IconName` ; décoratif |
| `Pill({ label, selected, onPress })` | choix dans une rangée (filtres, durées, jours, genres) |
| `Card({ tone?, style? })` | bloc arrondi ; sans `tone` : bord `rule` ; avec un accent ou `'sunset'` : aplat à grain |
| `Section({ title, action? })` | titre de section en `Label` (rôle `header`) avec bouton rond facultatif |
| `Field({ label, …TextInputProps })` | champ de saisie avec libellé (aussi `accessibilityLabel`) |
| `Empty({ mascot? })` | écran ou liste vide : phrase sobre (« Il n'y a rien ici. C'est voulu. ») ; `mascot` seulement quand il n'y a encore aucun livre |
| `Mascot({ height? })` | le corgi de l'icône (`assets/mascotte.png`, recadré de `android-icon-foreground.png`), décoratif ; écrans vides et feuille des nouveautés seulement |
| `Sheet({ visible, onClose, onGone?, actions })` | feuille qui monte du bas (`Modal`), texte qui défile et boutons toujours visibles ; retour Android = `onClose`. Une seule à la fois : iOS ignore celle qu'on ouvre pendant qu'une autre s'en va, `onGone` dit quand elle est partie (iOS seulement) |
| `Checkbox({ label, hint, checked, onPress })` | choix appliqué tout de suite ; toute la ligne se touche |
| `Cover({ name, title, width })` | miniature 2:3 d'une couverture enregistrée, sinon cadre avec le titre ; décorative |
| `CameraAccessButton` | caméra refusée : redemander, puis ouvrir les réglages |
| `TabBar`, `TabParts` | barre d'onglets ; ne servent qu'au layout des onglets |

Barre de progression : `AchievementPreview`. Remplissage orange brûlé (`colors.levels[4]`) sur un voile d'encre (`progressColors.track`), sans contour ni animation. Titre et barre forment un seul élément `progressbar` : `accessibilityLabel` « 4 succès sur 9 » et `accessibilityValue` `{ min, max, now }`, sans `text`, qu'Android lirait à la suite du libellé.

Progression d'un livre : `ProgressBar` ([ProgressBar.tsx](../../src/notes/ProgressBar.tsx)), sur la fiche (papier) et dans `BookCard` (aplat). Rempli `ink` sur un voile d'encre, sans contour : un accent se perdrait sur la carte du même accent.

- Les deux textes sont toujours là, l'un sur l'autre : le plus long (en pages) donne la hauteur, rien ne saute. Fondu de 200 ms, immédiat en animations réduites (réglage par défaut de `withTiming`). « 37 % » a une espace insécable à l'écran seulement (`progressView`).
- Au moins 44 pt à toucher (`minHeight`), sans hauteur fixe. L'appui long est celui de `Pressable` (500 ms) : un défilement ou un doigt qui bouge de plus de 10 pt l'annule.
- Fiche : un élément lu « Page 142 sur 380, 37 % », avec l'action `longpress` « Afficher en pourcentage » / « Afficher en pages ». Ni rôle `progressbar` ni `accessibilityValue` : le pourcentage serait dit deux fois.
- Accueil : la carte est un seul bouton, donc `onPress` retire `ProgressBar` du lecteur d'écran. La carte dit la progression (`cardLabel`, sans répéter la page du repère) et porte l'action. Appui court : ouvre le livre ; appui long : bascule sans l'ouvrir.
- Le libellé est le même dans les deux modes : `testID` (`progression-pages`, `progression-percent`) les distingue dans les parcours Maestro.

Composants de domaine réutilisables : `BookRow` + `rowHeight` (ligne de livre de hauteur connue), `StatusPicker`, `GenrePicker`, `BookForm`, `RankingList`, `Book3D` + `Halo`, `FinishPreview`, `AchievementItem`.

## La présentation

Fichiers : [src/onboarding/](../../src/onboarding/). Cinq pages plein écran (`accents`), jusque sous les barres système ; un seul `Book3D` posé par-dessus (`OnboardingBook`), qui reste en place pendant que les pages glissent derrière lui.

- **Une horloge** (`useDemo`) : `clock` va de 0 à `DURATIONS[page]` en `withTiming` linéaire, pour la page courante seulement, puis s'arrête. Tout se déduit de la page et de l'instant : `poseAt(page, t)` (livre), `timeOf(demo, index)` (décor). Quitter, balayer vite ou revenir ne laisse donc aucun état à réparer. Une page quittée garde son dernier instant (`paused`).
- **Enchaînement** : pendant `BLEND` (450 ms), `blend` mène de la pose affichée à celle de la nouvelle démo. Entre deux pages, le livre se penche avec le doigt (`swing`) et change de place et de taille (`interpolate` sur le défilement).
- **React** n'apprend que la page courante et la finition (`wornBy`), par `scheduleOnRN`. Le minuteur est fait de rouleaux de chiffres déplacés sur le fil UI (`demos/Timer`), avec `formatElapsed`.

| Page | Démo (instants dans `timing.ts`) | Durée |
|---|---|---|
| 1 `Arrive` | un tour, puis la couverture s'ouvre ; une lumière s'étend derrière | 2,5 s |
| 2 `Scan` | le trait lit le code-barres, le cadre s'élargit, le livre surgit | 2,7 s |
| 3 `Timer` | un tour lent, de 00:00 à 25:00 | 4,8 s |
| 4 `Unlock` | feuille « Première page », ruban, puis un tour pendant lequel la tranche devient dorée | 3,3 s |
| 5 `Close` | le livre s'ouvre, se referme et se pose sur un trait | 2,4 s |

- **Mise en page** : le texte prend sa hauteur, la scène le reste (au moins 15 % de l'écran). `bookBox` y place le livre au-dessus de la bande du décor (`stripHeight`), d'après l'étendue réelle de chaque démo (`ABOVE`, `BELOW`, mesurée dans `layout.test.ts` : changer une pose peut demander de les ajuster). Titre jusqu'à 96 avec `adjustsFontSizeToFit`, sur une ligne pour un mot seul. Sur un écran court, `fitText` réduit le titre, puis les textes, pour que tout se voie à la police normale. Les boutons de la page 5 restent en bas ; au-delà de `fontScale` 1,3, ils défilent avec le texte.
- **« Passer »** est posé par-dessus les pages, qui lui gardent sa hauteur : rien ne bouge quand il disparaît.
- **Lecteur d'écran** : livre, scènes et pages non courantes masqués ; « Page 2 sur 5. Scannez. » annoncé 400 ms après l'arrivée, à la suite de ce qui se lit (`queue`, iOS) ; les points sont un élément `adjustable` qui change de page.
- **Animations réduites** : horloge directement à la fin, livre et décor en fondu de 200 ms, sans penché. Un décor reste invisible tant que sa page n'est pas courante.
- Décor sans mise à l'échelle du système (`allowFontScaling={false}`) : il est décoratif et sa place est comptée.

## Accessibilité

- **Barre d'état** : icônes sombres demandées dans `_layout.tsx` (`StatusBar` de React Native). Expo Go les règle lui-même et cache un oubli : vérifier dans un vrai APK.
- **Retour iOS** : par le bord gauche seulement (`fullScreenGestureEnabled: false`), pour pouvoir tourner un livre en 3D.
- **Cibles de 44 pt au moins** : `Button` et `Field` `minHeight: 44`, `IconButton` 48, `StatusPicker` 44, lignes de notes et d'activité 44 ; `Pill` fait 36 + `hitSlop` 4 ; « Retirer » d'un classement a un `hitSlop` qui l'amène à 44.
- **Libellés** : tout `Pressable` a un `accessibilityRole` ; tout bouton sans texte a un `accessibilityLabel` précis (« Supprimer 30 min du 16 décembre 2026 »). Icônes et couvertures sont masquées au lecteur d'écran, le texte voisin dit tout. Graphiques (`WeekChart`, `YearGrid`, `Book3D`) : un seul élément `image` avec un libellé qui résume.
- **Messages** : erreurs en `accessibilityRole="alert"` et `accessibilityLiveRegion="polite"` ; sur iOS, `AccessibilityInfo.announceForAccessibility` (`SearchMessage`, déplacements dans `RankingList`).
- **Taille de police du système** : la mise en page suit `useWindowDimensions().fontScale` (`rowHeight`, `BookCard` passe le texte sous la couverture, `TimerControls`, `YearGrid`). Titres d'une ligne : `numberOfLines={1} adjustsFontSizeToFit`. Exceptions voulues : noms d'onglets `maxFontSizeMultiplier={1.2}`, icônes, titre du dos et décor de la présentation `allowFontScaling={false}`. Tester à la plus grande taille : tout bouton doit rester atteignable.
- **Actions alternatives** : un geste a toujours un équivalent (`accessibilityActions` « Monter / Descendre d'une place / Retirer du classement » sur `RankingRow`).
- **Animations réduites** : `useReducedMotion()` ; le mouvement est remplacé par un fondu de 200 ms avec `ReduceMotion.Never` (sinon Reanimated supprimerait aussi le fondu). Voir `Book3D`, `TabBar`, `RankingRow`. Dans le carrousel de l'accueil, `BookCard` supprime simplement la rotation des couvertures.

## Animations

- Toujours `react-native-reanimated` : `useSharedValue`, `useAnimatedStyle`, `withTiming`, `withSpring`, calculés sur le fil UI. Lire et écrire avec `.get()` / `.set()`.
- Une fonction appelée dans un style animé ou un geste est un worklet (`'worklet';`), ex. `faceTransform`, `nearness` dans `TabParts`. Un worklet n'est pas remonté en tête de fichier comme une fonction : le définir **avant** celui qui l'appelle (sinon « … is not a function »).
- Rappeler du code JS depuis un worklet : `scheduleOnRN` de `react-native-worklets` (`RankingList`).
- Gestes : `react-native-gesture-handler` 3, API hook `usePanGesture` (`Book3D`) ; `Gesture.Pan()` seulement pour `react-native-reorderable-list`, qui attend encore la classe (d'où l'unique `@ts-expect-error` du projet).
- Défilement suivi par `useAnimatedScrollHandler` (carrousel de l'accueil).
- Le mouvement est réservé aux moments qui comptent : présentation, scan, ouverture d'une fiche, rangement, onglet actif. Le reste est immédiat.
- Aucun `setState` à chaque image : un compteur qui tourne (`Elapsed`) est isolé dans son propre composant.

## Le livre en 3D

Fichiers : [src/book3d/](../../src/book3d/). Pas de moteur 3D.

- Cinq faces sœurs (`ribbon`, `back`, `pages`, `spine`, `front`), chacune un `Animated.View` positionné en absolu avec sa propre matrice 4×4 calculée par `faceTransform(face, pose, flatten)` (worklet). Une face est cachée (`opacity 0`) quand sa normale ne regarde pas la caméra.
- Pose : distance 900, inclinaison `TILT` 0,15 rad, angle de repos `REST` 0,45 rad. Épaisseur = 0,15 × hauteur. Largeur = hauteur × ratio de l'image, borné entre 0,55 et 0,85 ; 0,66 tant que l'image n'est pas chargée.
- **iOS** : `flatten` (profondeur aplatie), sinon le fond coupe les faces. **Android** : pas d'aplatissement, React Native décompose la matrice ; chaque face a `renderToHardwareTextureAndroid` pour éviter un filet clair aux arêtes. Chaque face déborde d'un point (`OVERLAP`).
- Face avant : couverture typographique (encre, titre et auteur) jusqu'au chargement de l'image. Dos et tranche : encre avec la couverture floutée (`blurRadius 20`) à 35 %, titre du dos tourné à 90°. Pages : `Edge` (voir « Finitions »).
- Entrée `scan` : un tour complet et une échelle de 0,6 à 1 en ressort ; entrée `open` : de 0 à `REST`. Le doigt fait tourner (0,01 rad par point) ; au lâcher, l'élan amène au tour entier le plus proche, sans rebond. Animations réduites : apparition et retour au repos en fondu.
- **Livre piloté** : avec `driver` (`angle`, `open`, `ribbon` en valeurs partagées), `Book3D` n'a ni entrée ni geste, et peut s'ouvrir. Deux faces s'ajoutent : `page` (première page) et `inside` (envers de la couverture, `Inside.tsx`), cachées tant que `open` vaut 0. `front` et `inside` tournent autour de l'arête du dos. Android redessine chaque face avec une caméra centrée sur elle : `pinHinge` y ramène la charnière contre le dos. Sert à la présentation seulement.
- `finish` remplace la finition de `FinishProvider` pour ce livre-là, sans toucher au choix.
- `Halo` : la couverture très floutée (`blurRadius 45`), le grain, puis un `radial-gradient` qui fond vers `paper`. Rien n'est affiché tant que l'image n'est pas chargée. Le parent doit centrer ses enfants.
- Utilisé dans `/nouveau`, `/couverture` et la fiche (`BookStage`), avec une scène de 380 et un livre de 240 de haut. Sans halo dans `FinishPreview` : 120 de haut au Profil, 240 sur `/finitions`.

### La 5e face : le ruban

`ribbon` est un plan parallèle aux couvertures, à mi-épaisseur (`half = 0` dans `faceTransform`), toujours visible. Il est monté seulement si le ruban n'est pas « aucun » (`finish.ribbon !== 'none'`).
- **Dessinée en premier**, avant `back`, `pages`, `spine`, `front` : le livre cache toujours le haut du ruban. Sur iOS, `flatten` supprime la profondeur et seul l'ordre de dessin décide de ce qui est devant : c'est cet ordre qui garde le rendu juste. Sur Android, la profondeur est gardée et l'ordre ne change rien. Ne pas la déplacer dans `Book3D` sans l'essayer sur iPhone (pas vérifié à l'écran, voir ci-dessous).
- Sa vue mesure `height + 2 × pendant` avec `top = −pendant` (`RIBBON_HANG` = 8 % de la hauteur) : son centre reste celui du livre, donc la matrice 4×4 reste juste, et rien ne déborde (la texture matérielle Android ne coupe rien).
- `Ribbon` : 1 ou 3 bandes (tricolore), largeur 6 % du livre, à 74 % depuis le dos (côté pages), pend de 8 % sous le livre et commence 4 % plus haut, caché dans le livre. Vu de dos, il passe à gauche.

### Finitions : tranches et rubans

Types et choix : [finish.ts](../../src/book3d/finish.ts) (`Finish = { edge: EdgeId | 'paper'; ribbon: RibbonId | 'none' }`). Fournisseur et recharges : [flux.md](flux.md), parcours 11. Identifiants du catalogue : `midnight` (et non `night`).

| Tranche (`Edge`) | Rendu |
|---|---|
| `paper` (défaut) | `#EFE6D2`, six filets `rule` |
| `marbled` (jaspée) | `#8E2F25`, 16 mouchetures `#4E1712` à positions fixes (les mêmes sur chaque livre) |
| `blue` | `#2F4A7A` |
| `black` | `#1F1B16` ; filets en papier à 22 % (des filets sombres y disparaîtraient) |
| `gilded` (dorée) | `experimental_backgroundImage` `linear-gradient(180deg, #C9A227 0%, #E8CF7A 100%)` |

Les filets d'une tranche colorée sont `rgba(31, 27, 22, 0.18)`.

| Ruban | Bandes |
|---|---|
| `red` | `#9E2B25` |
| `tricolor` | `#2B3A67`, `#F7F2E7`, `#A23B2A` |
| `midnight` | `#23305A` |
| `sage` | `#7E9A7A` |
| `gold` | `#C9A227` |

- Aucune de ces couleurs n'est dans `theme.ts` : ce sont des matières, pas des couleurs d'interface, et elles n'ont pas de test de contraste.
- `Pill` accepte `disabled` (texte `muted`, `accessibilityState.disabled`) : pastilles verrouillées du `FinishPicker`.
- Le carrousel de l'Accueil n'est pas en 3D : `BookCard` pose `Ribbon` (`tucked={false}`) sous la couverture et un liseré `Edge` de 5 pt à droite, seulement si la tranche n'est pas papier. Avec papier et aucun ruban, il est identique à la v1.
- Vérifié à l'écran sur Android seulement. iOS (ordre de dessin du ruban, dégradé doré) : à regarder sur iPhone.
