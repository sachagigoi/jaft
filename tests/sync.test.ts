import { describe, it, expect } from 'vitest';
import { runSync, HttpError, type Provider, type Connection, type Page } from '@/lib/sync/run';

const NOW = new Date('2026-12-08T12:00:00Z');
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86400000).toISOString();

function conn(cursor: Connection['cursor'] = {}): Connection {
  return { id: 'c1', ownerId: 'o1', provider: 'youtube', accessToken: 'tok', refreshToken: 'ref', cursor, status: 'ok' };
}

/** Fournisseur simulé : pages successives, erreurs injectables par numéro d'appel. */
function fakeProvider(pages: Page[], opts: { failOn?: Record<number, number>; refresh?: () => Promise<{ accessToken: string }> } = {}) {
  let calls = 0;
  const tokens: (string | undefined)[] = [];
  const p: Provider & { tokens: typeof tokens } = {
    name: 'youtube',
    tokens,
    async fetchPage(accessToken, pageToken) {
      calls++;
      tokens.push(accessToken);
      const status = opts.failOn?.[calls];
      if (status) throw new HttpError(status, 'simulé');
      const idx = pageToken ? Number(pageToken) : 0;
      return pages[idx];
    },
    refresh: opts.refresh ?? (async () => ({ accessToken: 'tok2' })),
  };
  return p;
}

function deps() {
  const ingested: { url: string; likedAt?: string }[] = [];
  const updates: Partial<Connection>[] = [];
  return {
    ingested,
    updates,
    d: {
      now: () => NOW,
      ingest: async (url: string, likedAt?: string) => {
        if (url.includes('bad')) throw new TypeError('URL invalide');
        ingested.push({ url, likedAt });
        return { created: true };
      },
      saveConnection: async (_id: string, patch: Partial<Connection>) => { updates.push(patch); },
    },
  };
}

describe('runSync', () => {
  it('premier passage : importe jusqu’à 2 ans et s’arrête au-delà', async () => {
    const p = fakeProvider([
      { items: [{ url: 'https://youtu.be/a', likedAt: daysAgo(1) }, { url: 'https://youtu.be/b', likedAt: daysAgo(400) }], next: '1' },
      { items: [{ url: 'https://youtu.be/c', likedAt: daysAgo(700) }, { url: 'https://youtu.be/d', likedAt: daysAgo(800) }], next: '2' },
      { items: [{ url: 'https://youtu.be/e', likedAt: daysAgo(900) }] },
    ]);
    const { d, ingested, updates } = deps();
    const r = await runSync(conn(), p, d);
    expect(ingested.map((i) => i.url)).toEqual(['https://youtu.be/a', 'https://youtu.be/b', 'https://youtu.be/c']);
    expect(r).toMatchObject({ added: 3, status: 'ok' });
    expect(updates.at(-1)?.cursor).toEqual({ initialDone: true, latestSeen: daysAgo(1) });
  });

  it('passages suivants : s’arrête au dernier like déjà vu', async () => {
    const p = fakeProvider([{ items: [{ url: 'https://youtu.be/n', likedAt: daysAgo(0) }, { url: 'https://youtu.be/a', likedAt: daysAgo(1) }], next: '1' }]);
    const { d, ingested } = deps();
    await runSync(conn({ initialDone: true, latestSeen: daysAgo(1) }), p, d);
    expect(ingested.map((i) => i.url)).toEqual(['https://youtu.be/n']);
  });

  it('élément indisponible ou URL invalide : compté dans skipped, la synchro continue', async () => {
    const p = fakeProvider([{ items: [{ url: 'https://youtu.be/a', likedAt: daysAgo(1), unavailable: true }, { url: 'bad', likedAt: daysAgo(2) }, { url: 'https://youtu.be/c', likedAt: daysAgo(3) }] }]);
    const { d, ingested } = deps();
    const r = await runSync(conn(), p, d);
    expect(r).toMatchObject({ added: 1, skipped: 2 });
    expect(ingested.map((i) => i.url)).toEqual(['https://youtu.be/c']);
  });

  it('erreur de base pendant l’ingestion : s’interrompt sans avancer le curseur, l’élément est repris ensuite', async () => {
    const pages: Page[] = [
      { items: [{ url: 'https://youtu.be/a', likedAt: daysAgo(1) }], next: '1' },
      { items: [{ url: 'https://youtu.be/b', likedAt: daysAgo(2) }, { url: 'https://youtu.be/c', likedAt: daysAgo(3) }] },
    ];
    const first = deps();
    first.d.ingest = async (url: string, likedAt?: string) => {
      if (url.endsWith('/b')) throw new Error('connexion Supabase perdue');
      first.ingested.push({ url, likedAt });
      return { created: true };
    };
    const r1 = await runSync(conn(), fakeProvider(pages), first.d);
    expect(r1).toMatchObject({ interrupted: true });
    const saved = first.updates.at(-1)!.cursor!;
    expect(saved).toMatchObject({ resume: '1' });
    expect(saved.initialDone).toBeFalsy();

    const second = deps();
    await runSync(conn(saved), fakeProvider(pages), second.d);
    expect(second.ingested.map((i) => i.url)).toEqual(['https://youtu.be/b', 'https://youtu.be/c']);
  });

  it('sauvegarde le curseur après chaque page (un arrêt brutal ne repart pas de zéro)', async () => {
    const pages: Page[] = [
      { items: [{ url: 'https://youtu.be/a', likedAt: daysAgo(1) }], next: '1' },
      { items: [{ url: 'https://youtu.be/b', likedAt: daysAgo(2) }], next: '2' },
      { items: [{ url: 'https://youtu.be/c', likedAt: daysAgo(3) }] },
    ];
    const { d, updates } = deps();
    await runSync(conn(), fakeProvider(pages), d);
    const resumes = updates.map((u) => u.cursor?.resume).filter(Boolean);
    expect(resumes).toEqual(['1', '2']);
  });

  it('respecte un budget de pages par passage puis reprend', async () => {
    const pages: Page[] = Array.from({ length: 5 }, (_, i) => ({ items: [{ url: `https://youtu.be/v${i}`, likedAt: daysAgo(i + 1) }], next: i < 4 ? String(i + 1) : undefined }));
    const first = deps();
    const r1 = await runSync(conn(), fakeProvider(pages), { ...first.d, maxPages: 2 });
    expect(r1).toMatchObject({ added: 2, interrupted: true });
    const second = deps();
    await runSync(conn(first.updates.at(-1)!.cursor!), fakeProvider(pages), second.d);
    expect(second.ingested.map((i) => i.url)).toEqual(['https://youtu.be/v2', 'https://youtu.be/v3', 'https://youtu.be/v4']);
    expect(second.updates.at(-1)?.cursor).toEqual({ initialDone: true, latestSeen: daysAgo(1) });
  });

  it('429 en cours de route : sauvegarde le curseur et reprend au passage suivant', async () => {
    const pages: Page[] = [
      { items: [{ url: 'https://youtu.be/a', likedAt: daysAgo(1) }], next: '1' },
      { items: [{ url: 'https://youtu.be/b', likedAt: daysAgo(2) }] },
    ];
    const first = deps();
    const r1 = await runSync(conn(), fakeProvider(pages, { failOn: { 2: 429 } }), first.d);
    expect(r1).toMatchObject({ added: 1, status: 'ok', interrupted: true });
    const saved = first.updates.at(-1)!.cursor!;
    expect(saved).toMatchObject({ resume: '1', pendingLatest: daysAgo(1) });
    expect(saved.initialDone).toBeFalsy();

    const second = deps();
    await runSync(conn(saved), fakeProvider(pages), second.d);
    expect(second.ingested.map((i) => i.url)).toEqual(['https://youtu.be/b']);
    expect(second.updates.at(-1)?.cursor).toEqual({ initialDone: true, latestSeen: daysAgo(1) });
  });

  it('401 : rafraîchit le jeton puis réessaie', async () => {
    const p = fakeProvider([{ items: [{ url: 'https://youtu.be/a', likedAt: daysAgo(1) }] }], { failOn: { 1: 401 } });
    const { d, ingested, updates } = deps();
    const r = await runSync(conn(), p, d);
    expect(p.tokens).toEqual(['tok', 'tok2']);
    expect(ingested).toHaveLength(1);
    expect(updates[0]).toMatchObject({ accessToken: 'tok2' });
    expect(r.status).toBe('ok');
  });

  it('401 et rafraîchissement impossible : passe en needs_reauth sans lever', async () => {
    const p = fakeProvider([], { failOn: { 1: 401 }, refresh: async () => { throw new HttpError(400, 'invalid_grant'); } });
    const { d, updates } = deps();
    const r = await runSync(conn(), p, d);
    expect(r.status).toBe('needs_reauth');
    expect(updates.at(-1)).toMatchObject({ status: 'needs_reauth' });
  });

  it('sans date de like (Reddit), s’arrête au premier élément déjà connu après l’import initial', async () => {
    const p = fakeProvider([{ items: [{ url: 'https://reddit.com/r/x/comments/new1' }, { url: 'https://reddit.com/r/x/comments/old1' }, { url: 'https://reddit.com/r/x/comments/new2' }] }]);
    const { d, ingested } = deps();
    d.ingest = async (url: string) => { ingested.push({ url }); return { created: !url.includes('old') }; };
    await runSync(conn({ initialDone: true, latestSeen: daysAgo(5) }), p, d);
    expect(ingested.map((i) => i.url)).toEqual(['https://reddit.com/r/x/comments/new1', 'https://reddit.com/r/x/comments/old1']);
  });
});
