import { randomUUID } from 'node:crypto';
import type { Category, Store } from '@/lib/store/types';
import type { Item } from '@/lib/items/types';

/** Implémentation en mémoire du Store, pour les tests. */
export function memoryStore(): Store & { items: Map<string, Item>; categories: Map<string, Category> } {
  const items = new Map<string, Item>();
  const categories = new Map<string, Category>();
  const pathOf = (c: Category): [string, string] => [categories.get(c.parentId!)!.name, c.name];
  return {
    items,
    categories,
    async findItemByNormalizedUrl(ownerId, normalizedUrl) {
      return [...items.values()].find((i) => i.ownerId === ownerId && i.normalizedUrl === normalizedUrl) ?? null;
    },
    async insertItem(data) {
      const item: Item = { tags: [], mediaType: 'other', ...data, id: randomUUID(), classificationStatus: 'pending', classificationAttempts: 0 };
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
    async listCategoryPaths(ownerId) {
      return [...categories.values()].filter((c) => c.ownerId === ownerId && c.parentId).map((c) => pathOf(c).join(' › ')).sort();
    },
    async findCategory(ownerId, parentId, key) {
      return [...categories.values()].find((c) => c.ownerId === ownerId && c.parentId === parentId && c.key === key) ?? null;
    },
    async insertCategory(ownerId, name, key, parentId) {
      const c: Category = { id: randomUUID(), ownerId, name, key, parentId };
      categories.set(c.id, c);
      return c;
    },
    async setItemCategory(itemId, categoryId) {
      const cur = items.get(itemId);
      const cat = categories.get(categoryId);
      if (cur && cat) items.set(itemId, { ...cur, categoryPath: pathOf(cat) });
    },
    async listPendingItemIds(limit) {
      return [...items.values()].filter((i) => i.classificationStatus === 'pending').slice(0, limit).map((i) => i.id);
    },
  };
}
