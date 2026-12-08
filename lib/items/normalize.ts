import type { Source } from './types';

const TRACKING = /^(utm_.*|fbclid|gclid|igsh|igshid|si|feature|ref|ref_src|mc_cid|mc_eid|share_id)$/i;

function clean(u: URL, keepParams: boolean): string {
  const params = new URLSearchParams();
  if (keepParams) u.searchParams.forEach((v, k) => { if (!TRACKING.test(k)) params.append(k, v); });
  const path = u.pathname.replace(/\/+$/, '') || '';
  const qs = params.toString();
  return `${u.protocol}//${u.hostname.toLowerCase()}${path}${qs ? `?${qs}` : ''}`;
}

export function normalizeUrl(raw: string): { normalizedUrl: string; source: Source; platformId?: string } {
  const u = new URL(raw.trim()); // lève une erreur si ce n'est pas une URL
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error(`URL non prise en charge : ${u.protocol}`);
  const host = u.hostname.toLowerCase().replace(/^(www\.|m\.|music\.)/, '');
  const parts = u.pathname.split('/').filter(Boolean);

  if (host === 'youtu.be' || host === 'youtube.com') {
    let id: string | null = null;
    if (host === 'youtu.be') id = parts[0] ?? null;
    else if (parts[0] === 'watch') id = u.searchParams.get('v');
    else if (['shorts', 'embed', 'live', 'v'].includes(parts[0] ?? '')) id = parts[1] ?? null;
    if (id) return { source: 'youtube', platformId: id, normalizedUrl: `https://www.youtube.com/watch?v=${id}` };
    return { source: 'youtube', normalizedUrl: clean(u, true) };
  }

  if (host === 'open.spotify.com') {
    const p = parts[0]?.startsWith('intl-') ? parts.slice(1) : parts;
    const [kind, id] = p;
    if (kind && id) return { source: 'spotify', platformId: id, normalizedUrl: `https://open.spotify.com/${kind}/${id}` };
    return { source: 'spotify', normalizedUrl: clean(u, false) };
  }

  if (host === 'reddit.com' || host === 'old.reddit.com' || host === 'redd.it') {
    const idx = parts.indexOf('comments');
    const platformId = idx >= 0 ? parts[idx + 1] : host === 'redd.it' ? parts[0] : undefined;
    const normalized = `https://www.reddit.com/${parts.join('/')}`.replace(/\/$/, '');
    return { source: 'reddit', platformId, normalizedUrl: host === 'redd.it' ? `https://redd.it/${parts[0]}` : normalized };
  }

  if (host === 'instagram.com') {
    const kinds = ['p', 'reel', 'reels', 'tv'];
    const platformId = kinds.includes(parts[0] ?? '') ? parts[1] : undefined;
    return { source: 'instagram', platformId, normalizedUrl: `https://www.instagram.com/${parts.join('/')}` };
  }

  if (host === 'soundcloud.com' || host === 'on.soundcloud.com') {
    return { source: 'soundcloud', normalizedUrl: `https://${host}/${parts.join('/')}` };
  }

  return { source: 'web', normalizedUrl: clean(u, true) };
}
