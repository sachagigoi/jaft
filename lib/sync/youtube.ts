import type { Provider } from './run';
import { getJson, refreshToken } from './http';

export const youtubeOAuth = {
  authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenUrl: 'https://oauth2.googleapis.com/token',
  scope: 'https://www.googleapis.com/auth/youtube.readonly',
  extraParams: { access_type: 'offline', prompt: 'consent' },
  clientId: () => process.env.GOOGLE_CLIENT_ID ?? '',
  clientSecret: () => process.env.GOOGLE_CLIENT_SECRET ?? '',
  basicAuth: false,
};

/** Playlist « LL » = vidéos J'aime ; snippet.publishedAt = date d'ajout à la playlist. */
export function youtube(f: typeof fetch = fetch): Provider {
  return {
    name: 'youtube',
    async fetchPage(accessToken, pageToken) {
      const qs = new URLSearchParams({ part: 'snippet,status', playlistId: 'LL', maxResults: '50' });
      if (pageToken) qs.set('pageToken', pageToken);
      const j = await getJson(f, `https://www.googleapis.com/youtube/v3/playlistItems?${qs}`, accessToken);
      return {
        next: j.nextPageToken,
        items: (j.items ?? []).map((it: any) => {
          const id = it.snippet?.resourceId?.videoId;
          const privacy = it.status?.privacyStatus;
          const unavailable = privacy === 'private' || privacy === 'privacyStatusUnspecified' || it.snippet?.title === 'Deleted video';
          return { url: `https://www.youtube.com/watch?v=${id}`, likedAt: it.snippet?.publishedAt, ...(unavailable ? { unavailable: true } : {}) };
        }),
      };
    },
    refresh: (conn) => refreshToken(f, youtubeOAuth.tokenUrl, conn.refreshToken ?? '', youtubeOAuth.clientId(), youtubeOAuth.clientSecret()),
  };
}
