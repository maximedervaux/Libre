# Libre : consignes pour les agents

- La spec fait autorité : [docs/spec.md](docs/spec.md).
- Avant de toucher au code, lire [docs/tech/README.md](docs/tech/README.md), puis seulement le fichier de `docs/tech/` utile à la tâche.

Règles d'or :

1. Node 26 (`.nvmrc`). Vérifier `node -v`.
2. Expo SDK 58, dans Expo Go, sauf le module natif `modules/reading-notification`, testé dans l'app de développement Android ([docs/tech/demarrer.md](docs/tech/demarrer.md)). Pas d'autre module natif. Paquets avec `npx expo install`, versions stables.
3. Seul l'ISBN quitte le téléphone : ni compte, ni serveur, ni suivi.
4. Les écrans affichent ; logique et SQL dans les modules de domaine, avec `db` et `now` en paramètres, et testés.
5. Pas de `any`, `as` ni `!` hors tests. Fichiers de moins de 150 lignes. Code en anglais, interface en français.
6. `npm run check` doit passer avant chaque commit. Commits courts, en français.
