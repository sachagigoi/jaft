import type { MediaType, PageMeta, Source } from './types';

export type Enriched = PageMeta & { mediaType: MediaType };

const OEMBED: Partial<Record<Source, string>> = {
  youtube: 'https://www.youtube.com/oembed?format=json&url=',
  spotify: 'https://open.spotify.com/oembed?url=',
  soundcloud: 'https://soundcloud.com/oembed?format=json&url=',
};

const DEFAULT_TYPE: Record<Source, MediaType> = {
  youtube: 'video', spotify: 'music', soundcloud: 'music', instagram: 'post', reddit: 'post', web: 'other',
};

const TIMEOUT_MS = 5000;
const MAX_HTML = 512 * 1024;

async function get(f: typeof fetch, url: string): Promise<Response | null> {
  try {
    const res = await f(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'user-agent': 'JaftBot/1.0 (+bibliothèque perso)' }, redirect: 'follow' });
    return res.ok ? res : null;
  } catch {
    return null;
  }
}

function decode(s: string): string {
  return s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
}

function metaTag(html: string, prop: string): string | undefined {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']*)["']|<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${prop}["']`, 'i');
  const m = html.match(re);
  const v = m?.[1] ?? m?.[2];
  return v ? decode(v) : undefined;
}

function compact<T extends object>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')) as T;
}

async function fromOEmbed(f: typeof fetch, endpoint: string, url: string): Promise<PageMeta> {
  const res = await get(f, endpoint + encodeURIComponent(url));
  if (!res) return {};
  try {
    const j = await res.json();
    return compact({ title: j.title, author: j.author_name, image: j.thumbnail_url });
  } catch {
    return {};
  }
}

async function fromOpenGraph(f: typeof fetch, url: string): Promise<PageMeta & { ogType?: string }> {
  const res = await get(f, url);
  if (!res || !(res.headers.get('content-type') ?? '').includes('html')) return {};
  const html = (await res.text()).slice(0, MAX_HTML);
  const title = metaTag(html, 'og:title') ?? html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim();
  return compact({
    title: title ? decode(title) : undefined,
    description: metaTag(html, 'og:description') ?? metaTag(html, 'description'),
    image: metaTag(html, 'og:image'),
    author: metaTag(html, 'author'),
    ogType: metaTag(html, 'og:type'),
  });
}

/** Récupère titre, description, miniature et auteur. Ne lève jamais : au pire, renvoie un titre de repli. */
export async function enrich(source: Source, url: string, given?: PageMeta, text?: string, f: typeof fetch = fetch): Promise<Enriched> {
  let fetched: PageMeta & { ogType?: string } = {};
  const endpoint = OEMBED[source];
  if (endpoint) fetched = await fromOEmbed(f, endpoint, url);
  if (!fetched.title && source !== 'instagram') fetched = { ...(await fromOpenGraph(f, url)), ...fetched };

  let mediaType = DEFAULT_TYPE[source];
  if (source === 'web') {
    const t = fetched.ogType ?? '';
    mediaType = t.startsWith('article') ? 'article' : t.startsWith('video') ? 'video' : t.startsWith('music') ? 'music' : 'other';
  }
  const { ogType: _ignored, ...meta } = fetched;
  // plateformes à oEmbed : les infos officielles priment (le titre lu dans une page YouTube peut être « YouTube »)
  const merged: PageMeta = endpoint ? { ...compact(given ?? {}), ...meta } : { ...meta, ...compact(given ?? {}) };
  if (!merged.title) {
    const fallback = text?.trim() || (source === 'instagram' ? 'Post Instagram' : undefined);
    if (fallback) merged.title = fallback.slice(0, 200);
  }
  return { ...compact(merged), mediaType };
}
