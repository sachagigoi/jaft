# Rayon

Rayon est le design system de la bibliothèque personnelle de contenus : une seule étagère où arrive ce qu'on aime sur YouTube, Spotify, SoundCloud, Reddit, Instagram et le web, rangé automatiquement par thème. L'esprit est celui d'une plateforme de lecture « à la Pocket » : beaucoup de blanc, un seul orange, des contenus qui passent avant l'interface.

## Principes

- **Le contenu d'abord.** Les vignettes et les titres portent la page ; l'interface reste en retrait (texte `ink`, métadonnées `ink-muted`, filets `line`).
- **Un seul orange, utilisé avec parcimonie.** `accent` marque l'identité (logo, onglet actif) ; `accent-strong` porte les liens et actions. Jamais d'orange en grand fond de page.
- **Propre mais pas générique.** Pas de dégradés, pas d'ombres portées, pas d'emoji, pas de cartes à bordure colorée sur le côté. Les séparations se font par des filets fins (`line`) ou des fonds `surface-muted`.
- **Redécouvrir plutôt que chercher.** La mise en avant (« À redécouvrir ») vient en tête ; la recherche est présente mais discrète.

## Couleurs

| Rôle | Token | Exemple d'usage |
| --- | --- | --- |
| Fond | `surface` | page, cartes |
| Fond doux | `surface-muted` | pastilles de catégorie, recherche |
| Filet | `line` | séparateurs de liste, bas de l'en-tête |
| Texte | `ink` | titres, titres de contenus |
| Texte secondaire | `ink-muted` | « YouTube · Musique › House · gardé en juin » |
| Marque | `accent` | logo, soulignement de l'onglet actif |
| Action | `accent-strong` | lien « Mélanger » |
| Aplats de vignette | `accent-tint`, `accent-soft` | en attente des vraies miniatures |

Le texte blanc sur `accent` ne passe pas le contraste en petite taille : pour un bouton plein, utiliser `accent-strong`.

## Typographie

Deux familles Google Fonts : **Archivo** (`display`) pour le logo et les titres, **Inter** (`sans`) pour tout le reste.

- `page-title` — « À redécouvrir », 30 px, Archivo 700
- `section-title` — « Derniers ajouts », « Catégories », 20 px
- `item-title` — titre d'un contenu, 15 px Inter 600
- `meta` — source · catégorie · date, 13 px en `ink-muted`
- `badge` — étiquette de source posée sur une vignette, 11 px 600

## Mise en page

- Conteneur centré, largeur max 1180 px, marges `space-8`.
- Sections séparées par `space-11`.
- Grille de cartes en colonnes auto (min 260 px), gouttière `space-5`.
- Sur mobile, les colonnes se replient ; la liste « Catégories » passe sous « Derniers ajouts ».

## Éléments récurrents

- **Carte « À redécouvrir »** : vignette 16:10 en `radius-lg`, badge de source blanc en bas à gauche, titre `item-title`, ligne `meta`.
- **Ligne de liste** : vignette 64×44 en `radius-sm`, titre tronqué sur une ligne, `meta` dessous, date à droite ; filet `line` au-dessus.
- **Pastille de catégorie** : fond `surface-muted`, `radius-md`, nom à gauche, compte en `meta` à droite.
- **Onglet actif** : texte `ink` souligné de 2 px en `accent`.

## Iconographie

Icônes au trait (2 px, bouts ronds), couleur `ink` ou `ink-muted`. Le logo est un carré `accent` en `radius-sm`, qui contient trois traits évoquant des livres sur une étagère, suivi du mot « Rayon » en Archivo 800.
