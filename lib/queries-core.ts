/** Logique pure des vues (testable sans base). */

const DAY = 86400000;
export const REDISCOVER_MIN_AGE_DAYS = 90;
export const REDISCOVER_VIEW_COOLDOWN_DAYS = 7;

export function rediscoverBounds(now: Date) {
  return {
    capturedBefore: new Date(now.getTime() - REDISCOVER_MIN_AGE_DAYS * DAY).toISOString(),
    viewedBefore: new Date(now.getTime() - REDISCOVER_VIEW_COOLDOWN_DAYS * DAY).toISOString(),
  };
}

export function isRediscoverable(item: { capturedAt: string; lastViewedAt?: string }, now: Date): boolean {
  const b = rediscoverBounds(now);
  return item.capturedAt < b.capturedBefore && (!item.lastViewedAt || item.lastViewedAt < b.viewedBefore);
}

/** Mélange les candidats, en privilégiant ceux jamais revus. */
export function pickRediscover<T extends { capturedAt: string; lastViewedAt?: string }>(items: T[], now: Date, limit: number, rand: () => number = Math.random): T[] {
  const ok = items.filter((i) => isRediscoverable(i, now));
  const shuffled = ok.map((i) => ({ i, k: rand() + (i.lastViewedAt ? 1 : 0) })).sort((a, b) => a.k - b.k);
  return shuffled.slice(0, limit).map((x) => x.i);
}

export function slugify(s: string): string {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function countByTopCategory(paths: [string, string][]): { name: string; slug: string; count: number }[] {
  const m = new Map<string, number>();
  for (const [top] of paths) m.set(top, (m.get(top) ?? 0) + 1);
  return [...m.entries()].map(([name, count]) => ({ name, slug: slugify(name), count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'fr'));
}
