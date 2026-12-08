import type { Store } from '@/lib/store/types';
import { enrich } from '@/lib/items/enrich';
import { classifyItem, anthropicCall, InvalidClassificationError, type CallModel } from './classify';
import { resolveCategory } from './categories';

export const MAX_ATTEMPTS = 5;

export type RunDeps = { store: Store; callModel?: CallModel; fetchImpl?: typeof fetch };

/** Enrichit (si besoin) puis classe un élément. Ne lève jamais : un échec laisse l'élément pending (ou failed après MAX_ATTEMPTS réponses invalides). */
export async function enrichAndClassify(itemId: string, deps: RunDeps): Promise<void> {
  const { store } = deps;
  const item = await store.getItem(itemId);
  if (!item || item.classificationStatus !== 'pending') return;

  let current = item;
  if (!item.thumbnail || !item.title || item.mediaType === 'other') {
    const meta = await enrich(item.source, item.url, { title: item.title, description: item.description, image: item.thumbnail, author: item.author }, item.sharedText, deps.fetchImpl);
    const patch = { title: meta.title, description: meta.description, thumbnail: meta.image, author: meta.author, mediaType: meta.mediaType };
    await store.updateItem(itemId, patch);
    current = { ...item, ...Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)) };
  }

  try {
    const existing = await store.listCategoryPaths(item.ownerId);
    const result = await classifyItem(current, existing, deps.callModel ?? anthropicCall);
    const categoryId = await resolveCategory(store, item.ownerId, result.category);
    await store.setItemCategory(itemId, categoryId);
    await store.updateItem(itemId, { tags: result.tags, classificationStatus: 'done', classificationAttempts: item.classificationAttempts + 1 });
  } catch (err) {
    console.error('classification échouée', itemId, err);
    // panne d'API, clé manquante, réseau : on réessaiera sans pénalité
    if (!(err instanceof InvalidClassificationError)) return;
    const attempts = item.classificationAttempts + 1;
    await store.updateItem(itemId, { classificationAttempts: attempts, classificationStatus: attempts >= MAX_ATTEMPTS ? 'failed' : 'pending' });
  }
}

/** Reprend les éléments pending (cron). */
export async function classifyPending(deps: RunDeps, limit = 50): Promise<number> {
  const ids = await deps.store.listPendingItemIds(limit);
  for (const id of ids) await enrichAndClassify(id, deps);
  return ids.length;
}
