# Libre

Un carnet de lecture pour vos livres papier. Aucun compte, aucun abonnement, aucun serveur.

[Le site](https://libre-six-mu.vercel.app) · [Télécharger pour Android](https://github.com/maximedervaux/Libre/releases/latest)

<p>
  <img src="site/images/ecran-lire-360.webp" width="240" alt="Un livre en cours de lecture dans Libre">
  <img src="site/images/ecran-classement-360.webp" width="240" alt="Le classement des livres terminés">
  <img src="site/images/ecran-profil-360.webp" width="240" alt="Le Profil et ses chiffres de lecture">
</p>

## Pourquoi cette app

Je suis étudiant en développement depuis quelques années, et je cherchais un moyen de suivre mes lectures. Mais entre les comptes à créer et les fuites de données à répétition, je n'avais plus envie de confier ça à un service de plus. J'ai donc fait mon app, où tout reste sur le téléphone.

Au final je l'ai trouvée sympa, alors autant terminer la démarche : la publier, et apprendre comment ça marche.

## Un projet développé par IA

C'est un parti pris : je n'ai pas codé Libre, je l'ai fait développer par une IA. Je voulais voir ce que ça fait d'être de l'autre côté, celui du client qui a un besoin et qui doit l'expliquer.

Je ne l'ai pas laissée faire n'importe quoi pour autant. J'ai plutôt joué le rôle du lead dev, en imposant une façon de travailler :

- une [spec](docs/spec.md), qui décrit ce que l'app doit faire et qui fait autorité ;
- des [règles de code](docs/tech/README.md) à respecter ;
- des [contrôles automatiques](docs/tech/pipeline.md) avant chaque commit : types, style et tests.

## Ce que fait Libre

- **Scanner** un livre : le code-barres donne le titre, l'auteur et la couverture, et le livre apparaît en 3D.
- **Suivre** son temps de lecture, avec un minuteur ou après coup, et la page où l'on en est.
- **Noter** ce qu'on veut retenir.
- **Classer** ses livres terminés : pas d'étoiles, une place.
- **Débloquer** des succès, qui changent l'allure des livres.
- **Importer** sa liste de Babelio, Goodreads ou StoryGraph, et **exporter** toutes ses données dans un fichier.

L'app est disponible sur Android. Le code est prévu aussi pour iPhone, mais aucune version n'y est publiée.

## Vos données

Vos livres, vos notes et vos temps de lecture restent sur le téléphone. L'app n'envoie que de quoi trouver un livre et sa couverture, comme son ISBN, à Open Library et à la Bibliothèque nationale de France. Le détail est dans [réseau et vie privée](docs/tech/reseau-et-vie-privee.md).

En contrepartie, la seule sauvegarde est le fichier que vous exportez : pensez-y de temps en temps.

## Lancer le projet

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

`assets/fonts/` contient la police Atkinson Hyperlegible Next (Braille Institute), sous [licence SIL OFL](assets/fonts/AtkinsonHyperlegibleNext-OFL.txt).

`modules/reading-notification/` est le module natif Android de la notification du minuteur.

## Licence

Libre est un logiciel libre, sous [licence GPL-3.0](LICENSE) : chacun peut l'utiliser, le modifier et le redistribuer, à condition de garder le code ouvert sous la même licence. Exceptions : la police OpenDyslexic, et GSAP dans `site/js/`, qui gardent la leur.
