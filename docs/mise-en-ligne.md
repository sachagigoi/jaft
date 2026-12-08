# Mise en ligne de Jaft

## 1. Supabase

1. Crée un projet Supabase, région UE.
2. Dans l'éditeur SQL, exécute `supabase/migrations/0001_init.sql`.
3. Dans **Authentication → Users**, crée ton utilisateur avec ton e-mail, puis copie son **UID**. Cet UID devient `RAYON_OWNER_ID`.
4. Dans **Authentication → Sign In / Providers**, **désactive « Allow new users to sign up »** : sinon n'importe qui peut créer un compte avec la clé publique (l'app refuse déjà tout autre compte que le tien, mais autant fermer la porte).
5. Dans **Authentication → URL configuration**, renseigne l'adresse Vercel comme Site URL et ajoute `https://TON-APP/auth/callback` aux redirections autorisées.

## 2. Variables d'environnement sur Vercel

| Variable | Valeur |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API (secret) |
| `RAYON_OWNER_ID` | l'UID créé à l'étape 1.3 |
| `RAYON_API_TOKEN` | une longue chaîne aléatoire (`openssl rand -hex 32`), pour l'extension et le Raccourci |
| `CRON_SECRET` | une autre chaîne aléatoire (Vercel l'envoie aux crons) |
| `ANTHROPIC_API_KEY` | ta clé API Claude |
| `CLAUDE_MODEL` | facultatif, `claude-haiku-5-5` par défaut |
| `APP_URL` | `https://TON-APP` (sans slash final) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google Cloud : API YouTube Data v3 + écran OAuth ; redirection `https://TON-APP/api/connect/youtube` |
| `SPOTIFY_CLIENT_ID` / `SPOTIFY_CLIENT_SECRET` | developer.spotify.com ; redirection `https://TON-APP/api/connect/spotify` |
| `REDDIT_CLIENT_ID` / `REDDIT_CLIENT_SECRET` | reddit.com/prefs/apps, type « web app » ; redirection `https://TON-APP/api/connect/reddit` |
| `SOUNDCLOUD_CLIENT_ID` / `SOUNDCLOUD_CLIENT_SECRET` | seulement si SoundCloud t'a accordé un accès API |

Une source dont les identifiants manquent apparaît comme « Non disponible » dans les Réglages. Les autres fonctionnent normalement.

## 3. Déploiement

Importe le dépôt `sachagigoi/jaft` dans Vercel. Les deux crons de `vercel.json` sont créés automatiquement :
- `/api/cron/sync` toutes les 15 min ;
- `/api/cron/classify` toutes les 5 min.

**Attention, plan Hobby (gratuit) :** Vercel **refuse le déploiement** si un cron tourne plus d'une fois par jour. Deux options :
- **Plan Pro** : garde `vercel.json` tel quel.
- **Rester en Hobby** : supprime le bloc `crons` de `vercel.json` (ou le fichier) et programme un cron externe gratuit (cron-job.org, GitHub Actions…) qui appelle `GET https://TON-APP/api/cron/sync` toutes les 15 min et `GET https://TON-APP/api/cron/classify` toutes les 5 min, avec l'en-tête `Authorization: Bearer CRON_SECRET`.

## 4. Premiers pas

1. Ouvre l'app et connecte-toi avec le lien envoyé par e-mail.
2. Dans **Réglages**, connecte YouTube, Spotify et Reddit. La première synchro importe les 2 dernières années, puis l'IA classe les contenus par lots de 50 toutes les 5 min. La barre de progression suit l'avancement.
3. Extension : dans `chrome://extensions`, active le mode développeur, clique sur **Charger l'extension non empaquetée** et choisis le dossier `extension/`. Dans ses **Réglages**, renseigne l'adresse de l'app et `RAYON_API_TOKEN`.
4. iPhone : suis `docs/raccourci-ios.md`.
