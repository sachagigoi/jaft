import type { IngestInput } from './ingest';
import type { Origin, PageMeta } from './types';

const EXTERNAL_ORIGINS: Origin[] = ['extension', 'shortcut'];
const URL_RE = /https?:\/\/[^\s<>"']+/i;
const META_FIELDS: (keyof PageMeta)[] = ['title', 'description', 'image', 'author'];

export type ParsedRequest = { ok: true; input: IngestInput } | { ok: false; error: string };

/** Valide le corps de POST /api/items (extension, Raccourci iOS). */
export function parseItemRequest(body: unknown): ParsedRequest {
  if (!body || typeof body !== 'object') return { ok: false, error: 'JSON attendu' };
  const b = body as Record<string, unknown>;
  const origin: Origin = EXTERNAL_ORIGINS.includes(b.origin as Origin) ? (b.origin as Origin) : 'extension';
  let text = typeof b.text === 'string' ? b.text.trim() : '';
  let url = typeof b.url === 'string' ? b.url.trim() : '';

  if (!url) {
    const m = text.match(URL_RE);
    if (!m) return { ok: false, error: 'url manquante' };
    url = m[0].replace(/[.,;:!?)]+$/, '');
    text = text.replace(m[0], '').replace(/\s+/g, ' ').trim();
  } else if (text === url) {
    text = '';
  }

  const meta: PageMeta = {};
  if (b.meta && typeof b.meta === 'object') {
    for (const k of META_FIELDS) {
      const v = (b.meta as Record<string, unknown>)[k];
      if (typeof v === 'string' && v.trim()) meta[k] = v.trim().slice(0, 2000);
    }
  }

  // date d'origine (import des favoris existants) : seulement une date passée valide
  let capturedAt: string | undefined;
  if (typeof b.capturedAt === 'string') {
    const t = Date.parse(b.capturedAt);
    if (!Number.isNaN(t) && t <= Date.now()) capturedAt = new Date(t).toISOString();
  }

  return {
    ok: true,
    input: { url, text: text ? text.slice(0, 2000) : undefined, origin, ...(Object.keys(meta).length || b.meta ? { meta } : {}), ...(capturedAt ? { capturedAt } : {}) },
  };
}
