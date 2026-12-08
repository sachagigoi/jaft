import type { Provider } from './run';
import { getJson, refreshToken } from './http';

export const soundcloudOAuth = {
  authorizeUrl: 'https://secure.soundcloud.com/authorize',
  tokenUrl: 'https://secure.soundcloud.com/oauth/token',
  scope: '',
  extraParams: {},
  clientId: () => process.env.SOUNDCLOUD_CLIENT_ID ?? '',
  clientSecret: () => process.env.SOUNDCLOUD_CLIENT_SECRET ?? '',
  basicAuth: true,
};

/** Disponible seulement si une app SoundCloud a été acceptée (SOUNDCLOUD_CLIENT_ID défini). */
export const soundcloudAvailable = () => !!process.env.SOUNDCLOUD_CLIENT_ID;

export function soundcloud(f: typeof fetch = fetch): Provider {
  return {
    name: 'soundcloud',
    async fetchPage(accessToken, pageToken) {
      const url = pageToken?.startsWith('https://api.soundcloud.com/') ? pageToken : 'https://api.soundcloud.com/me/likes/tracks?limit=50&linked_partitioning=true';
      const j = await getJson(f, url, accessToken, { accept: 'application/json; charset=utf-8' });
      return {
        next: j.next_href ?? undefined,
        items: (j.collection ?? []).filter((t: any) => t.permalink_url).map((t: any) => ({ url: t.permalink_url })),
      };
    },
    refresh: (conn) => refreshToken(f, soundcloudOAuth.tokenUrl, conn.refreshToken ?? '', soundcloudOAuth.clientId(), soundcloudOAuth.clientSecret(), true),
  };
}
