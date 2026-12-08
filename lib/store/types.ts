import type { Item, NewItem } from '@/lib/items/types';

/** Accès aux données. Implémentation Supabase en production, en mémoire dans les tests. */
export interface Store {
  findItemByNormalizedUrl(ownerId: string, normalizedUrl: string): Promise<Item | null>;
  insertItem(data: NewItem): Promise<Item>;
  getItem(id: string): Promise<Item | null>;
  updateItem(id: string, patch: Partial<Item>): Promise<void>;
}
