import type { Provider } from './run';
import { getJson, refreshToken } from './http';

const UA = { 'user-agent': 'web:jaft:1.0 (bibliothèque perso)' };

export const redditOAuth = {
  authorizeUrl: 'https://www.reddit.com/api/v1/authorize',
  tokenUrl: 'https://www.reddit.com/api/v1/access_token',
  scope: 'identity history',
  extraParams: { duration: 'permanent' },
  clientId: () => process.env.REDDIT_CLIENT_ID ?? '',
  clientSecret: () => process.env.REDDIT_CLIENT_SECRET ?? '',
  basicAuth: true,
};

/** Reddit ne donne pas la date de sauvegarde : likedAt reste vide, l'arrêt se fait au premier élément déjà connu. */
export function reddit(f: typeof fetch = fetch): Provider {
  let username: string | null = null;
  return {
    name: 'reddit',
    async fetchPage(accessToken, pageToken) {
      username ??= (await getJson(f, 'https://oauth.reddit.com/api/v1/me', accessToken, UA)).name as string;
      const qs = new URLSearchParams({ limit: '100', raw_json: '1' });
      if (pageToken) qs.set('after', pageToken);
      const j = await getJson(f, `https://oauth.reddit.com/user/${encodeURIComponent(username)}/saved?${qs}`, accessToken, UA);
      return {
        next: j.data?.after ?? undefined,
        items: (j.data?.children ?? []).filter((c: any) => c.data?.permalink).map((c: any) => ({ url: `https://www.reddit.com${c.data.permalink}` })),
      };
    },
    refresh: (conn) => refreshToken(f, redditOAuth.tokenUrl, conn.refreshToken ?? '', redditOAuth.clientId(), redditOAuth.clientSecret(), true),
  };
}
