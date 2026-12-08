import type { Provider } from './run';
import { getJson, refreshToken } from './http';

export const spotifyOAuth = {
  authorizeUrl: 'https://accounts.spotify.com/authorize',
  tokenUrl: 'https://accounts.spotify.com/api/token',
  scope: 'user-library-read',
  extraParams: {},
  clientId: () => process.env.SPOTIFY_CLIENT_ID ?? '',
  clientSecret: () => process.env.SPOTIFY_CLIENT_SECRET ?? '',
  basicAuth: true,
};

export function spotify(f: typeof fetch = fetch): Provider {
  return {
    name: 'spotify',
    async fetchPage(accessToken, pageToken) {
      const url = pageToken?.startsWith('https://api.spotify.com/') ? pageToken : 'https://api.spotify.com/v1/me/tracks?limit=50';
      const j = await getJson(f, url, accessToken);
      return {
        next: j.next ?? undefined,
        items: (j.items ?? [])
          .filter((it: any) => it.track?.external_urls?.spotify)
          .map((it: any) => ({ url: it.track.external_urls.spotify, likedAt: it.added_at })),
      };
    },
    refresh: (conn) => refreshToken(f, spotifyOAuth.tokenUrl, conn.refreshToken ?? '', spotifyOAuth.clientId(), spotifyOAuth.clientSecret(), true),
  };
}
