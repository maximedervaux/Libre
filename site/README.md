# Site vitrine de Libre

Pages statiques écrites à la main : pas de dépendance, pas d’étape de build. Rien n’est chargé d’un autre site.

- `index.html`, `vie-privee.html`, `404.html` : les pages.
- `css/site.css` : la charte et la mise en page. `css/livre.css` : le livre 3D.
- `js/main.js` : manipuler le livre, télécharger l’APK directement, préparer l’e-mail d’un futur testeur. Le site marche sans.
- `vercel.json` : adresses sans `.html`, en-têtes de sécurité, cache d’une semaine pour les images.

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
