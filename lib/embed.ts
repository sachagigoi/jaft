import type { Item } from '@/lib/items/types';

/** URL d'intégration du lecteur officiel, quand la plateforme en propose un. */
export function embedUrl(item: Pick<Item, 'source' | 'platformId' | 'normalizedUrl'>): string | null {
  if (item.source === 'youtube' && item.platformId) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(item.platformId)}`;
  if (item.source === 'spotify') {
    const m = item.normalizedUrl.match(/open\.spotify\.com\/(track|album|playlist|episode|show)\/([A-Za-z0-9]+)/);
    if (m) return `https://open.spotify.com/embed/${m[1]}/${m[2]}`;
  }
  if (item.source === 'soundcloud') return `https://w.soundcloud.com/player/?url=${encodeURIComponent(item.normalizedUrl)}&visual=false`;
  return null;
}

export const SOURCE_LABEL: Record<Item['source'], string> = {
  youtube: 'YouTube', spotify: 'Spotify', reddit: 'Reddit', soundcloud: 'SoundCloud', instagram: 'Instagram', web: 'Web',
};
