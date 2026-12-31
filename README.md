# Libre

Carnet de lecture mobile (iOS et Android). Aucun compte, aucun abonnement, aucun serveur.

Spec : [docs/spec.md](docs/spec.md)

## Lancer

Il faut [nvm](https://github.com/nvm-sh/nvm) et l'app Expo Go sur le téléphone.

```sh
nvm install      # Node 26, version lue dans .nvmrc
npm install
npm start        # Expo Go
```

Scanner ensuite le QR code : avec l'appareil photo sur iPhone, avec Expo Go sur Android. Le téléphone et l'ordinateur doivent être sur le même réseau.

La notification du minuteur (Android) est du code natif, absent d'Expo Go : elle se teste dans une [app de développement](docs/tech/demarrer.md#app-de-développement-android).

## Vérifier

```sh
npm run check    # types, linter, tests et gardes du projet, lancés aussi avant chaque commit
```

## Code

Chaque dossier de `src/` est un domaine, avec ses tests à côté.

- `achievements/` : succès calculés et leur célébration.
- `app/` : les écrans, un fichier par route (Expo Router).
- `backup/` : exporter et importer toutes les données en JSON.
- `book3d/` : le livre en 3D, son halo, ses finitions (tranche, ruban).
- `books/` : livres, ISBN, Open Library, BnF, couvertures, recherche.
- `genres/` : proposer, choisir ou créer un genre.
- `home/` : livres en cours et activité récente de l'accueil.
- `notes/` : page en cours et notes.
- `profile/` : temps total, livres terminés par genre et choix des finitions, pour le Profil.
- `ranking/` : classement général et par genre.
- `readings/` : temps de lecture, graphique de la semaine, vue annuelle.
- `report/` : signaler un problème par e-mail, dernière erreur gardée.
- `shared/` : base SQLite, dates, thème et composants communs.
- `test/` : base de données en mémoire pour les tests.
- `timer/` : le minuteur et la fin de séance.
- `whatsNew/` : les nouveautés, montrées après une mise à jour.

`assets/fonts/` contient la police OpenDyslexic (Abbie Gonzalez), sous [licence SIL OFL](assets/fonts/OpenDyslexic-OFL.txt).

`modules/reading-notification/` est le module natif Android de la notification du minuteur.

## Licence

Libre est un logiciel libre, sous [licence GPL-3.0](LICENSE) : chacun peut l'utiliser, le modifier et le redistribuer, à condition de garder le code ouvert sous la même licence.
