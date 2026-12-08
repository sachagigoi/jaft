import { randomUUID } from 'node:crypto';
import type { Store } from '@/lib/store/types';
import type { Item } from '@/lib/items/types';

/** Implémentation en mémoire du Store, pour les tests. */
export function memoryStore(): Store & { items: Map<string, Item> } {
  const items = new Map<string, Item>();
  return {
    items,
    async findItemByNormalizedUrl(ownerId, normalizedUrl) {
      return [...items.values()].find((i) => i.ownerId === ownerId && i.normalizedUrl === normalizedUrl) ?? null;
    },
    async insertItem(data) {
      const item: Item = {
        tags: [],
        mediaType: 'other',
        ...data,
        id: randomUUID(),
        classificationStatus: 'pending',
        classificationAttempts: 0,
      };
      items.set(item.id, item);
      return item;
    },
    async getItem(id) {
      return items.get(id) ?? null;
    },
    async updateItem(id, patch) {
      const cur = items.get(id);
      if (cur) items.set(id, { ...cur, ...patch });
    },
  };
}
