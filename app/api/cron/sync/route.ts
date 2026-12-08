import { NextResponse } from 'next/server';
import { isCronRequest } from '@/lib/cron';
import { createServiceSupabase } from '@/lib/supabase/server';
import { ConnectionStore } from '@/lib/store/connections';
import { getStore } from '@/lib/store';
import { PROVIDERS } from '@/lib/sync/providers';
import { runSync } from '@/lib/sync/run';
import { ingestItem } from '@/lib/items/ingest';

export const maxDuration = 300;

export async function GET(req: Request) {
  if (!isCronRequest(req)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const connections = new ConnectionStore(createServiceSupabase());
  const store = getStore();
  const results: Record<string, unknown> = {};

  for (const conn of await connections.list()) {
    const def = PROVIDERS[conn.provider];
    if (conn.status !== 'ok' || !def.available()) continue;
    try {
      results[conn.provider] = await runSync(conn, def.make(), {
        now: () => new Date(),
        // pas de classification immédiate : le cron /api/cron/classify traite les éléments par lots
        ingest: (url, likedAt) => ingestItem({ url, origin: 'sync', capturedAt: likedAt }, { store, ownerId: conn.ownerId, onCreated: () => {} }),
        saveConnection: (id, patch) => connections.update(id, { ...patch, lastSyncAt: new Date().toISOString() }),
      });
    } catch (err) {
      // une source en panne n'empêche pas les autres
      results[conn.provider] = { error: String(err) };
    }
  }
  return NextResponse.json(results);
}
