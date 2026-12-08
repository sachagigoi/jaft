import type { Store } from '@/lib/store/types';
import type { Origin, PageMeta } from './types';
import { normalizeUrl } from './normalize';

export type IngestInput = { url: string; text?: string; meta?: PageMeta; origin: Origin; capturedAt?: string };
export type IngestDeps = { store: Store; ownerId: string; onCreated: (id: string) => void | Promise<void> };

export async function ingestItem(input: IngestInput, deps: IngestDeps): Promise<{ id: string; created: boolean }> {
  const { normalizedUrl, source, platformId } = normalizeUrl(input.url);
  const existing = await deps.store.findItemByNormalizedUrl(deps.ownerId, normalizedUrl);
  if (existing) return { id: existing.id, created: false };

  const item = await deps.store.insertItem({
    ownerId: deps.ownerId,
    source,
    url: input.url,
    normalizedUrl,
    platformId,
    title: input.meta?.title,
    description: input.meta?.description,
    thumbnail: input.meta?.image,
    author: input.meta?.author,
    sharedText: input.text,
    capturedAt: input.capturedAt ?? new Date().toISOString(),
    captureOrigin: input.origin,
  });

  try {
    await deps.onCreated(item.id);
  } catch (err) {
    // l'élément est enregistré ; le cron de classification le reprendra (statut pending)
    console.error('onCreated a échoué pour', item.id, err);
  }
  return { id: item.id, created: true };
}
