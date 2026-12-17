# Libre : spec v1

> **Libre.** Vos livres. Aucun compte. Aucun abonnement. Aucun serveur.

## But

Une app mobile très légère pour scanner ses livres papier, les retrouver, noter son temps de lecture, prendre des notes et les classer par préférence. On ne lit pas de livres dans l'app.

## Principes

- **Aucun compte, aucun serveur à nous, aucune pub, aucun suivi.** Les données restent sur le téléphone.
- **Gratuite**, sans fonction payante.
- **Utilisable hors ligne.** Seule la recherche d'un livre par ISBN a besoin d'internet. Seul l'ISBN est alors envoyé, à Open Library.
- **Légère** : pas de fonction ni de dépendance qui ne serve pas la v1.

## Fonctionnalités

### 1. Ajouter un livre
- Scanner le code-barres (EAN-13 commençant par 978 ou 979).
- Récupérer titre, auteur et couverture sur Open Library. La couverture est enregistrée sur le téléphone.
- L'utilisateur vérifie et corrige avant d'enregistrer.
- Livre introuvable, hors ligne ou caméra refusée : saisie manuelle (titre obligatoire ; auteur et ISBN facultatifs).
- ISBN déjà présent : ouvrir la fiche existante, ne pas créer de doublon.

### 2. Bibliothèque
- Liste des livres avec couverture, titre et auteur.
- Recherche par titre ou auteur.
- Supprimer un livre, après confirmation, supprime aussi ses lectures, ses notes et sa couverture.

### 3. Temps de lecture
- Depuis la fiche d'un livre : « Aujourd'hui, j'ai lu X min ». Saisie manuelle, pas de chronomètre.
- La date est aujourd'hui par défaut et peut être changée pour un jour passé.
- La fiche montre le total et l'historique ; une entrée peut être supprimée.

### 4. Notes
- Plusieurs notes de texte par livre : ajouter, modifier, supprimer.

### 5. Classement
- Un seul classement personnel, ordonné en glissant les livres. Pas d'étoiles.
- L'utilisateur choisit quels livres y entrent ; il peut les en retirer sans les supprimer de la bibliothèque.

### 6. Sauvegarde
- Exporter toutes les données dans un fichier JSON via la feuille de partage du téléphone.
- Importer ce fichier remplace les données actuelles, après confirmation. Un fichier invalide ne modifie rien.
- Les couvertures ne sont pas dans le fichier ; elles sont retéléchargées quand c'est possible.

## Charte graphique

- Style liseuse : fond crème type papier, texte encre presque noir, peu de couleurs, pas d'ombres ni de dégradés.
- Titres en police à empattements, beaucoup d'espace, animations minimales.
- Les écrans vides assument le vide, dans l'esprit « il n'y a rien, et c'est voulu ».
- Contraste du texte d'au moins 4,5:1.
- Logo : LIBRE, avec un V barré remplacé par le B.

## Technique

- Expo et TypeScript, iOS et Android, un seul code.
- Développement dans Expo Go : uniquement des bibliothèques compatibles avec Expo Go. SDK 58, la version prise en charge par l'Expo Go de l'App Store (58.0.9, vérifié le 17/12/2026).
- Node 26 (LTS).
- Données dans SQLite (`expo-sqlite`), scan avec `expo-camera`.
- Tests automatiques sur la logique : validation ISBN, lecture des réponses Open Library, base de données, classement, export/import.
- Interface en français.

## Hors périmètre v1

- **IA (v2)** : aide à la compréhension et suggestions de livres, avec la clé API de l'utilisateur. Désactivée par défaut ; l'app reste complète sans elle.
- Lecture d'EPUB ou de PDF, compte, synchronisation, statistiques avancées, rappels, mode sombre.
- Bouton de don dans l'app : en v1, le lien de don est sur la page de téléchargement.
- Publication sur les stores.
