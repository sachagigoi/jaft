export type ProviderName = 'youtube' | 'spotify' | 'reddit' | 'soundcloud';

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(`${status} ${message}`);
    this.name = 'HttpError';
  }
}

export type SyncCursor = {
  initialDone?: boolean;
  /** Date du like le plus récent déjà importé (fin de synchro réussie). */
  latestSeen?: string;
  /** Jeton de page où reprendre après une interruption (429, délai). */
  resume?: string;
  /** Like le plus récent vu pendant la synchro interrompue. */
  pendingLatest?: string;
};

export type Connection = {
  id: string;
  ownerId: string;
  provider: ProviderName;
  accessToken: string;
  refreshToken?: string;
  expiresAt?: string;
  cursor: SyncCursor;
  status: 'ok' | 'needs_reauth';
};

/** Un like / un élément sauvegardé, du plus récent au plus ancien. likedAt absent : le fournisseur ne le donne pas. */
export type SyncEntry = { url: string; likedAt?: string; unavailable?: boolean };
export type Page = { items: SyncEntry[]; next?: string };

export interface Provider {
  name: ProviderName;
  fetchPage(accessToken: string, pageToken?: string): Promise<Page>;
  refresh(conn: Connection): Promise<{ accessToken: string; refreshToken?: string; expiresAt?: string }>;
}

export type SyncDeps = {
  now: () => Date;
  /** Pages traitées au plus par passage (borne la durée d'une fonction serverless). */
  maxPages?: number;
  ingest: (url: string, likedAt?: string) => Promise<{ created: boolean }>;
  saveConnection: (id: string, patch: Partial<Connection>) => Promise<void>;
};

export type SyncResult = { added: number; skipped: number; status: Connection['status']; interrupted?: boolean };

const TWO_YEARS_MS = 730 * 86400000;
const DEFAULT_MAX_PAGES = 20;

const isBadUrl = (err: unknown) => err instanceof TypeError || (err instanceof Error && err.message.startsWith('URL'));

/** Synchronise un compte. Ne lève pas pour les erreurs du fournisseur : l'état est enregistré dans la connexion. */
export async function runSync(conn: Connection, provider: Provider, deps: SyncDeps): Promise<SyncResult> {
  const cursor = conn.cursor ?? {};
  const since = cursor.initialDone && cursor.latestSeen ? cursor.latestSeen : new Date(deps.now().getTime() - TWO_YEARS_MS).toISOString();
  let token = conn.accessToken;
  let pageToken = cursor.resume;
  let newest = cursor.pendingLatest;
  let added = 0;
  let skipped = 0;
  let refreshed = false;

  const finish = async (patch: Partial<Connection>, result: SyncResult) => {
    await deps.saveConnection(conn.id, patch);
    return result;
  };

  const interrupt = () =>
    finish({ cursor: { ...cursor, initialDone: cursor.initialDone, resume: pageToken, pendingLatest: newest } }, { added, skipped, status: 'ok', interrupted: true });
  const maxPages = deps.maxPages ?? DEFAULT_MAX_PAGES;

  for (let n = 0; n < maxPages; n++) {
    let page: Page;
    try {
      page = await provider.fetchPage(token, pageToken);
    } catch (err) {
      if (err instanceof HttpError && err.status === 401 && !refreshed) {
        refreshed = true;
        try {
          const t = await provider.refresh({ ...conn, accessToken: token });
          token = t.accessToken;
          await deps.saveConnection(conn.id, { ...t, status: 'ok' });
          n--;
          continue;
        } catch {
          return finish({ status: 'needs_reauth' }, { added, skipped, status: 'needs_reauth' });
        }
      }
      if (err instanceof HttpError && err.status === 401) {
        return finish({ status: 'needs_reauth' }, { added, skipped, status: 'needs_reauth' });
      }
      // 429, 5xx, réseau : on garde la position pour reprendre au passage suivant
      return interrupt();
    }

    for (const entry of page.items) {
      if (entry.likedAt && entry.likedAt <= since) return complete();
      if (entry.unavailable) { skipped++; continue; }
      try {
        const r = await deps.ingest(entry.url, entry.likedAt);
        if (r.created) added++;
        else if (!entry.likedAt && cursor.initialDone) return complete();
      } catch (err) {
        if (!isBadUrl(err)) return interrupt(); // base indisponible : on reprendra cette page
        skipped++;
      }
      if (entry.likedAt && (!newest || entry.likedAt > newest)) newest = entry.likedAt;
    }
    if (!page.next) return complete();
    pageToken = page.next;
    // point de reprise après chaque page : un arrêt brutal de la fonction ne repart pas de zéro
    await deps.saveConnection(conn.id, { cursor: { ...cursor, resume: pageToken, pendingLatest: newest } });
  }
  return interrupt();

  async function complete(): Promise<SyncResult> {
    const latestSeen = [newest, cursor.latestSeen].filter(Boolean).sort().at(-1);
    return finish(
      { cursor: { initialDone: true, ...(latestSeen ? { latestSeen } : {}) }, status: 'ok' },
      { added, skipped, status: 'ok' },
    );
  }
}
