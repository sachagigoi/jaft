import type { Provider, ProviderName } from './run';
import { youtube, youtubeOAuth } from './youtube';
import { spotify, spotifyOAuth } from './spotify';
import { reddit, redditOAuth } from './reddit';
import { soundcloud, soundcloudOAuth, soundcloudAvailable } from './soundcloud';

export type OAuthConfig = {
  authorizeUrl: string; tokenUrl: string; scope: string; extraParams: Record<string, string>;
  clientId: () => string; clientSecret: () => string; basicAuth: boolean;
};

export const PROVIDERS: Record<ProviderName, { label: string; make: () => Provider; oauth: OAuthConfig; available: () => boolean }> = {
  youtube: { label: 'YouTube', make: () => youtube(), oauth: youtubeOAuth, available: () => !!youtubeOAuth.clientId() },
  spotify: { label: 'Spotify', make: () => spotify(), oauth: spotifyOAuth, available: () => !!spotifyOAuth.clientId() },
  reddit: { label: 'Reddit', make: () => reddit(), oauth: redditOAuth, available: () => !!redditOAuth.clientId() },
  soundcloud: { label: 'SoundCloud', make: () => soundcloud(), oauth: soundcloudOAuth, available: soundcloudAvailable },
};

export const isProvider = (p: string): p is ProviderName => p in PROVIDERS;
