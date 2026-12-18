# Libre

Carnet de lecture mobile (iOS et Android). Aucun compte, aucun abonnement, aucun serveur.

Spec : [docs/spec.md](docs/spec.md)

## Lancer

Il faut [nvm](https://github.com/nvm-sh/nvm) et l'app Expo Go sur le téléphone.

```sh
nvm install      # Node 26, version lue dans .nvmrc
npm install
npx expo start --go
```

Scanner ensuite le QR code : avec l'appareil photo sur iPhone, avec Expo Go sur Android. Le téléphone et l'ordinateur doivent être sur le même réseau.

Sans le mode Expo Go, les touches `i` et `a` demandent un identifiant d'app (« bundle identifier ») : appuyer sur `s` pour changer de mode.

## Vérifier

```sh
npm run check    # types, linter et tests, lancés aussi avant chaque commit
```

## Code

Chaque dossier de `src/` est un domaine, avec ses tests à côté.

- `achievements/` : succès calculés et leur célébration.
- `ai/` : assistant IA facultatif (clé, modèles, recommandations).
- `app/` : les écrans, un fichier par route (Expo Router).
- `backup/` : exporter et importer toutes les données en JSON.
- `book3d/` : le livre en 3D, son halo, ses finitions (tranche, ruban).
- `books/` : livres, ISBN, Open Library, BnF, couvertures, recherche.
- `genres/` : proposer, choisir ou créer un genre.
- `home/` : livres en cours et activité récente de l'accueil.
- `notes/` : notes et repère de lecture.
- `profile/` : temps total, livres terminés par genre et choix des finitions, pour le Profil.
- `ranking/` : classement général et par genre.
- `readings/` : temps de lecture, graphique de la semaine, vue annuelle.
- `shared/` : base SQLite, dates, thème et composants communs.
- `test/` : base de données en mémoire pour les tests.
- `timer/` : le minuteur et la fin de séance.
