# Jaft — bibliothèque de contenus — Design (V1)

_Date : 2026-12-08 · Statut : brouillon, en attente de validation_

## Intention

Sacha consomme des contenus sur beaucoup de plateformes : Instagram, YouTube, Reddit, Spotify, SoundCloud. Ce qu'il met de côté finit éparpillé dans les favoris de chaque app. Il veut **un seul endroit** où tout arrive automatiquement et où l'IA range les contenus par sujet, thème et catégorie, pour **redécouvrir** ce qu'il a gardé. Par exemple, toute sa musique YouTube, Spotify et SoundCloud au même endroit.

Usage : personnel, un seul utilisateur.

## Objectifs

- Capter les contenus avec le moins de friction possible, sur l'ordi et sur l'iPhone. Les gestes habituels (like, favori) suffisent quand c'est possible.
- Classer automatiquement chaque contenu avec des catégories créées par l'IA au fil de l'eau, sans taxonomie définie à l'avance.
- Une interface tournée vers la **redécouverte** : mise en avant, contenus oubliés, mélange par thème. La recherche est secondaire.
- Lire les contenus sans quitter l'app (lecteurs YouTube, Spotify et SoundCloud intégrés) quand la plateforme le permet.

## Hors périmètre (V1)

- Le partage à des amis (reporté par Sacha, à reprendre en V2).
- L'app iOS native et l'extension de partage native (option B, écartée pour la V1).
- Le multi-utilisateur.

## Anti-objectifs (échec même si « ça marche »)

- Devoir trier ou étiqueter à la main pour que ce soit utilisable.
- Une simple liste de liens qui renvoie vers chaque app.
- Des catégories qui explosent en doublons (« House », « house music », « Musique house »).

## Contraintes

- iPhone : une webapp ne peut pas s'inscrire dans le menu Partager → passer par un Raccourci Apple.
- Instagram : aucune API publique pour les posts enregistrés. La capture se fait seulement via l'extension (desktop) ou le Raccourci (iPhone). Les métadonnées récupérables côté serveur sont limitées.
- Reddit : accès API restreint, mais une « script app » personnelle pour son propre compte reste possible.
- SoundCloud : l'accès à l'API pour les nouvelles apps est à vérifier. À défaut, capture manuelle seulement.

## Approches envisagées

1. **Raccourci iOS (choisi)** : webapp hébergée, extension Chrome et Raccourci Apple pour le menu Partager de l'iPhone. Rapide, gratuit, sans App Store.
2. **Extension de partage iOS native** (Swift) : plus intégrée, mais il faut un compte développeur à 99 €/an (sinon l'app expire tous les 7 jours) et beaucoup plus de travail. Gardée pour plus tard si le Raccourci gêne.
3. _Écartée :_ une app 100 % locale (Mac). Incompatible avec la capture sur iPhone et la synchro des comptes.

Sacha a choisi l'approche 1.

## Architecture

- **Webapp** : Next.js, hébergée sur Vercel, responsive (ordi et iPhone, installable sur l'écran d'accueil).
- **Données et connexion** : Supabase (Postgres et Auth). Un seul compte.
- **Classification** : API Claude, appelée à chaque nouvel élément.
- **Points d'entrée de capture** (tous vers une API `POST /api/items` authentifiée par jeton personnel) :
  1. **Synchro de comptes** (tâche planifiée, environ toutes les 15 min) : likes YouTube, titres likés Spotify, posts sauvegardés Reddit, et SoundCloud si l'API le permet. Connexion OAuth une fois.
  2. **Extension navigateur** (Chromium uniquement : Chrome, Arc, Brave, Edge) : écoute les nouveaux favoris du navigateur, propose un bouton « Envoyer à ma bibliothèque » et envoie aussi les métadonnées visibles dans la page (utile pour Instagram).
  3. **Raccourci iOS** : depuis le menu Partager, envoie l'URL (et le texte partagé s'il y en a) à l'API.
- **Dédoublonnage** par URL normalisée et identifiant de plateforme.

## Modèle de données (esquisse)

- `items` : id, source (youtube/spotify/reddit/soundcloud/instagram/web), url, id_plateforme, titre, description, miniature, auteur, type (vidéo, musique, post, article…), capturé_le, origine_capture (synchro, extension, raccourci), dernière_vue_le, json_brut.
- `categories` : id, nom, parent_id (deux niveaux, ex. Musique › House mélodique).
- `item_categories` : lien n–n avec un score de confiance.
- `connexions` : jetons OAuth par plateforme, curseur de synchro.

## Classification par IA

- Entrées : titre, description, auteur, source, et la miniature si utile.
- Claude reçoit la **liste des catégories existantes** et doit en réutiliser une en priorité. Il n'en crée une nouvelle que si aucune ne convient, ce qui limite les doublons.
- Sortie : une catégorie principale (niveau 1 › niveau 2), des tags libres secondaires et le type de média.
- Sacha peut corriger une catégorie à la main, mais ce n'est pas nécessaire au fonctionnement.

## Interface (V1)

```
┌─────────────────────────────────────┐
│  À redécouvrir                      │
│  [▶ morceau SC] [▶ vidéo YT] [post] │
│                                     │
│  Musique · 42   Cuisine · 18        │
│  Design · 27    Voyages · 9         │
└─────────────────────────────────────┘
```

- **Accueil** : un carrousel « À redécouvrir » (contenus anciens ou jamais revus), puis les catégories avec leur nombre d'éléments.
- **Vue catégorie** : une grille de cartes, filtrable par source ou par type. Pour la musique, une file de lecture qui enchaîne YouTube, Spotify et SoundCloud.
- **Fiche contenu** : le lecteur intégré quand c'est possible, sinon l'aperçu et le lien.
- **Recherche** : une barre simple, secondaire.

## Identité visuelle

- Direction choisie par Sacha : **A · Rayon**, dans l'esprit Pocket, blanc et orange, propre sans faire « généré par IA ».
- Design system de référence : **Rayon** — https://claude.ai/artifact/BcUhy9nDpdzxBnZb4HV6Wu (couleurs, typo Archivo + Inter, espacements, rayons, règles d'usage). La webapp et l'extension en reprennent les tokens en variables CSS.
- Maquette de l'accueil : https://claude.ai/artifact/SwRgZQh8eACp7WARWC9jqk (artboard A).

## Laissé au constructeur

- La mise en page des écrans autres que l'accueil, dans le respect de Rayon.
- La fréquence exacte de la synchro et la gestion des quotas d'API.
- Le choix du modèle Claude et le prompt de classification.
- La stratégie de métadonnées pour Instagram (données de l'extension, OG tags, oEmbed).

## Décisions de Sacha

- **Import de l'historique** : au démarrage, importer les likes et favoris des **2 dernières années** (YouTube, Spotify, Reddit, favoris du navigateur). Le classement se fait par lots en tâche de fond, avec une progression visible dans l'app.
- **Navigateur** : extension **Chromium** uniquement (Chrome, Arc, Brave, Edge). Pas de Safari en V1.

## Choix faits par Claude (à vérifier)

- Stack : Next.js + Vercel + Supabase + API Claude.
- Synchro environ toutes les 15 min.
- Catégories sur deux niveaux, créées par l'IA en réutilisant d'abord celles qui existent.
- Un seul compte, protégé par la connexion Supabase. Le Raccourci et l'extension s'authentifient avec un jeton personnel.
