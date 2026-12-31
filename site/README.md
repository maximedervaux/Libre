# Site vitrine de Libre

Pages statiques écrites à la main : pas d’étape de build. Rien n’est chargé d’un autre site. Seule dépendance : GSAP, copié dans `js/`.

- `index.html`, `vie-privee.html`, `404.html` : les pages.
- `css/site.css` : la charte et la mise en page. `css/livre.css` : le livre 3D.
- `js/livre.js` : range les chapitres (`.chapter`) sur les pages du livre et les tourne avec le défilement.
- `js/main.js` : télécharger l’APK directement.
- `js/gsap.min.js`, `js/ScrollTrigger.min.js` : GSAP 3.15.1, fichiers d’origine. Ils gardent leur propre licence, gratuite mais pas libre (https://gsap.com/standard-license) : la GPL du projet ne les couvre pas.
- `js/main.js` : manipuler le livre, télécharger l’APK directement, préparer l’e-mail d’un futur testeur. Le site marche sans.
- `vercel.json` : adresses sans `.html`, en-têtes de sécurité, cache d’une semaine pour les images.

## Le livre

Sur ordinateur, une double page par chapitre : l’image à gauche, les mots à droite. Sur téléphone, une seule page avec les deux. Sans JavaScript, avec les animations réduites ou sur un écran trop bas, les chapitres se suivent simplement : garder les deux versions lisibles.

Un chapitre : un mot, une phrase, une image. Ne pas y faire de liste ni y compter les succès, pour ne pas avoir à changer le site quand l’app en gagne. Pour ajouter un chapitre : une `<section class="chapter">` de plus, sa couleur dans `STAGES` (`livre.js`) et `.tint-N` (`site.css`), et la hauteur de `.tome.live`.

## À chaque nouvelle version de l’app

Changer le numéro dans `<span id="version">`, entre les commentaires `VERSION` de `index.html`. C’est le seul endroit.

Le script en tire l’adresse `releases/download/v<version>/Libre-<version>.apk` : garder ces noms pour l’étiquette et le fichier sur GitHub, et publier la version avant de changer le site. Sans JavaScript, et par le QR code, on arrive sur `/releases/latest`, toujours à jour. En cas d’oubli, le bouton propose l’ancienne version, encore téléchargeable.

Relire aussi, si elles changent, la taille (« environ 70 Mo ») et la version d’Android nécessaire. Une image modifiée doit changer de nom, à cause du cache.

## Mettre en ligne sur Vercel

1. **Add New… > Project**, puis importer le dépôt `maximedervaux/Libre`.
2. **Root Directory** : `site`. **Framework Preset** : Other. Le reste vient de `vercel.json`.
3. **Deploy**. Vérifier ensuite `/`, `/vie-privee` et une adresse qui n’existe pas.

Vercel met en ligne la branche de production, `main` par défaut : le dossier `site/` doit y être. Ne pas activer Web Analytics ni Speed Insights, la page Vie privée dit qu’il n’y a pas de mesure d’audience.

Une fois l’adresse connue, la mettre devant `/images/og.jpg` dans `index.html` (`og:image`) : les réseaux sociaux demandent une adresse complète.

## Voir le site sur son ordinateur

`npx serve site` depuis la racine du dépôt.
