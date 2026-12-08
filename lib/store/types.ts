import type { Item, NewItem } from '@/lib/items/types';

export type Category = { id: string; ownerId: string; name: string; key: string; parentId: string | null };

/** Accès aux données. Implémentation Supabase en production, en mémoire dans les tests. */
export interface Store {
  findItemByNormalizedUrl(ownerId: string, normalizedUrl: string): Promise<Item | null>;
  insertItem(data: NewItem): Promise<Item>;
  getItem(id: string): Promise<Item | null>;
  updateItem(id: string, patch: Partial<Item>): Promise<void>;

  /** Chemins « Parent › Enfant » existants. */
  listCategoryPaths(ownerId: string): Promise<string[]>;
  findCategory(ownerId: string, parentId: string | null, key: string): Promise<Category | null>;
  insertCategory(ownerId: string, name: string, key: string, parentId: string | null): Promise<Category>;
  /** Remplace la catégorie principale d'un élément (catégorie de niveau 2). */
  setItemCategory(itemId: string, categoryId: string): Promise<void>;
  listPendingItemIds(limit: number): Promise<string[]>;
}
