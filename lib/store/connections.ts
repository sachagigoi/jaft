import type { SupabaseClient } from '@supabase/supabase-js';
import type { Connection, ProviderName } from '@/lib/sync/run';

const toConn = (r: any): Connection => ({
  id: r.id, ownerId: r.owner_id, provider: r.provider, accessToken: r.access_token ?? '', refreshToken: r.refresh_token ?? undefined,
  expiresAt: r.expires_at ?? undefined, cursor: r.cursor ?? {}, status: r.status,
});

export class ConnectionStore {
  constructor(private db: SupabaseClient) {}

  async list(ownerId?: string): Promise<(Connection & { lastSyncAt?: string })[]> {
    let q = this.db.from('connections').select('*');
    if (ownerId) q = q.eq('owner_id', ownerId);
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []).map((r) => ({ ...toConn(r), lastSyncAt: r.last_sync_at ?? undefined }));
  }

  async upsert(ownerId: string, provider: ProviderName, t: { accessToken: string; refreshToken?: string; expiresAt?: string }) {
    const { error } = await this.db.from('connections').upsert(
      { owner_id: ownerId, provider, access_token: t.accessToken, refresh_token: t.refreshToken, expires_at: t.expiresAt, status: 'ok' },
      { onConflict: 'owner_id,provider' },
    );
    if (error) throw error;
  }

  async update(id: string, patch: Partial<Connection> & { lastSyncAt?: string }) {
    const row: Record<string, unknown> = {};
    if (patch.accessToken !== undefined) row.access_token = patch.accessToken;
    if (patch.refreshToken !== undefined) row.refresh_token = patch.refreshToken;
    if (patch.expiresAt !== undefined) row.expires_at = patch.expiresAt;
    if (patch.cursor !== undefined) row.cursor = patch.cursor;
    if (patch.status !== undefined) row.status = patch.status;
    if (patch.lastSyncAt !== undefined) row.last_sync_at = patch.lastSyncAt;
    const { error } = await this.db.from('connections').update(row).eq('id', id);
    if (error) throw error;
  }

  async remove(ownerId: string, provider: ProviderName) {
    const { error } = await this.db.from('connections').delete().eq('owner_id', ownerId).eq('provider', provider);
    if (error) throw error;
  }
}
