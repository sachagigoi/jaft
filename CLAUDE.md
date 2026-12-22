# Jaft — instructions pour Claude Code

Jaft est la bibliothèque personnelle de Sacha. Les contenus likés ou mis de côté sur YouTube, Spotify, Reddit, SoundCloud, Instagram et le web y arrivent tout seuls, sont classés par IA et sont présentés pour être **redécouverts**. L'app n'a qu'un seul utilisateur. L'interface et les messages sont **en français**.

- Brief et décisions : `docs/specs/2026-12-08-bibliotheque-design.md`
- Plan V1 (fait) : `docs/superpowers/plans/2026-12-08-rayon-v1.md`
- Mise en ligne, variables, OAuth : `docs/mise-en-ligne.md` · Raccourci iPhone : `docs/raccourci-ios.md`
- Design system **Rayon** : `design-system/` (référence : https://claude.ai/artifact/BcUhy9nDpdzxBnZb4HV6Wu). Le blanc domine, avec un seul orange : `--accent` pour l'identité, `--accent-strong` pour les liens et les actions. Titres en Archivo, texte en Inter. Pas de dégradés, pas d'ombres, pas d'emoji.

## Commandes

```bash
npm install
npm test            # vitest (tests/**/*.test.ts) — doit rester vert
npm run typecheck   # tsc --noEmit
npm run build       # next build (polices auto-hébergées, pas besoin de réseau Google)
npm run dev
```

## Architecture

- **Next.js 15 App Router** sur Vercel (région `cdg1`), **Supabase** (Postgres + Auth, RLS par propriétaire).
- `app/api/items` reçoit les captures (extension, Raccourci iOS) : `parseItemRequest` → `ingestItem`.
- `lib/items/` : `normalize.ts` (URL normalisée et dédoublonnage), `ingest.ts`, `enrich.ts` (oEmbed et balises OG ; ne lève jamais d'erreur), `request.ts`.
- `lib/classify/` : classement sur 2 niveaux « Thème › Sous-thème ». Le modèle réutilise les catégories existantes. `model-config.ts` passe par Vercel AI Gateway (`AI_GATEWAY_API_KEY` ou jeton OIDC), ou appelle Anthropic directement si `ANTHROPIC_API_KEY` est défini. Seules les réponses invalides consomment une tentative (`MAX_ATTEMPTS = 5`).
- `lib/sync/` : `runSync` (curseur, reprise, 401 → rafraîchissement du jeton → `needs_reauth`, budget de pages) et un module par fournisseur.
- `lib/store/` : accès aux données via l'interface `Store`. En production c'est Supabase (clé service, toujours **après** `requireUser`) ; dans les tests, `tests/helpers/memoryStore.ts`.
- `lib/queries.ts` : requêtes des pages, avec le client de session (RLS). La logique pure est dans `lib/queries-core.ts`.
- `lib/auth.ts` : `requireUser` n'accepte que la session du propriétaire (`RAYON_OWNER_ID`) ou `Bearer RAYON_API_TOKEN`.
- `extension/` : extension Chromium MV3 en JS simple, sans build ; elle se charge « non empaquetée ».
- Crons : **GitHub Actions** (`.github/workflows/cron.yml`, plan Vercel Hobby) appelle `/api/cron/sync` (toutes les 15 min) et `/api/cron/classify` (toutes les 5 min) avec `Bearer CRON_SECRET`.
- Migrations SQL : `supabase/migrations/` (déjà appliquées au projet Supabase `flpqsvqatmkshckxenfm`).

## Règles de travail

- **TDD** : écrire le test, le voir échouer, puis coder. Garder une logique testable sans base de données (injecter les dépendances, comme `fetch`, `callModel` ou `Store`).
- Ne jamais commiter de secret. Les variables se règlent dans Vercel (projet `jaft`, équipe `sachagigois-projects`).
- Travailler sur une branche et ouvrir une PR ; `main` déploie en production sur https://jaft.vercel.app.

## Infra

| Service | Référence |
| --- | --- |
| Vercel | projet `jaft` (`prj_DAXd4j3FVoJIHhnwR9bV77ElgJtc`), production https://jaft.vercel.app |
| Supabase | projet `jaft` (`flpqsvqatmkshckxenfm`), région eu-west-3 |
| GitHub | `sachagigoi/jaft`, secrets Actions `CRON_SECRET` et `JAFT_URL` |

## Reste à faire

- Identifiants OAuth Google (YouTube), Spotify et Reddit dans Vercel pour activer la synchro (voir `docs/mise-en-ligne.md`). SoundCloud seulement si un accès API est obtenu.
- Défauts mineurs connus :
  - dédoublonnage Instagram `/p` vs `/reel`, `redd.it`, `on.soundcloud.com`, liens Reddit `/s/` ;
  - une capture en double ne complète pas la légende ;
  - une erreur de base de données avant le `try` interrompt un lot de classement ;
  - OAuth `?error=access_denied` relance l'écran d'autorisation ;
  - la recherche plante avec `"` ou `\` ;
  - la file de l'extension peut s'emmêler entre deux envois, et une erreur 401 est muette ;
  - `markViewed` est aussi appelé après le formulaire de catégorie.
- Vérification visuelle des écrans à 1280 et 390 px jamais faite.
- Partage aux amis : reporté (V2).
