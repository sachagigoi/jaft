import type { SupabaseClient } from '@supabase/supabase-js';
import type { Item, NewItem } from '@/lib/items/types';
import type { Category, Store } from './types';

type Row = Record<string, any>;

export function rowToItem(r: Row): Item {
  return {
    id: r.id,
    ownerId: r.owner_id,
    source: r.source,
    url: r.url,
    normalizedUrl: r.normalized_url,
    platformId: r.platform_id ?? undefined,
    title: r.title ?? undefined,
    description: r.description ?? undefined,
    thumbnail: r.thumbnail ?? undefined,
    author: r.author ?? undefined,
    mediaType: r.media_type,
    sharedText: r.shared_text ?? undefined,
    tags: r.tags ?? [],
    capturedAt: r.captured_at,
    captureOrigin: r.capture_origin,
    lastViewedAt: r.last_viewed_at ?? undefined,
    classificationStatus: r.classification_status,
    classificationAttempts: r.classification_attempts ?? 0,
    categoryPath: pathFromJoin(r.item_categories),
  };
}

function pathFromJoin(join: any): [string, string] | undefined {
  const c = Array.isArray(join) ? join[0]?.categories : undefined;
  return c?.name && c?.parent?.name ? [c.parent.name, c.name] : undefined;
}

export const ITEM_SELECT = '*, item_categories(categories(name, parent:parent_id(name)))';
const toCategory = (r: Row): Category => ({ id: r.id, ownerId: r.owner_id, name: r.name, key: r.key, parentId: r.parent_id });

const COLS: Record<string, string> = {
  ownerId: 'owner_id', source: 'source', url: 'url', normalizedUrl: 'normalized_url', platformId: 'platform_id',
  title: 'title', description: 'description', thumbnail: 'thumbnail', author: 'author', mediaType: 'media_type',
  sharedText: 'shared_text', tags: 'tags', capturedAt: 'captured_at', captureOrigin: 'capture_origin',
  lastViewedAt: 'last_viewed_at', classificationStatus: 'classification_status', classificationAttempts: 'classification_attempts',
};

export function itemToRow(p: Partial<Item>): Row {
  const row: Row = {};
  for (const [k, v] of Object.entries(p)) if (COLS[k] && v !== undefined) row[COLS[k]] = v;
  return row;
}

export class SupabaseStore implements Store {
  constructor(protected db: SupabaseClient) {}

  async findItemByNormalizedUrl(ownerId: string, normalizedUrl: string) {
    const { data, error } = await this.db.from('items').select('*').eq('owner_id', ownerId).eq('normalized_url', normalizedUrl).maybeSingle();
    if (error) throw error;
    return data ? rowToItem(data) : null;
  }

  async insertItem(data: NewItem) {
    const { data: row, error } = await this.db.from('items').insert(itemToRow(data)).select('*').single();
    if (error?.code === '23505') {
      // capture simultanée par deux chemins : l'autre a gagné
      const existing = await this.findItemByNormalizedUrl(data.ownerId, data.normalizedUrl);
      if (existing) return existing;
    }
    if (error) throw error;
    return rowToItem(row);
  }

  async getItem(id: string) {
    const { data, error } = await this.db.from('items').select(ITEM_SELECT).eq('id', id).maybeSingle();
    if (error) throw error;
    return data ? rowToItem(data) : null;
  }

  async updateItem(id: string, patch: Partial<Item>) {
    const { error } = await this.db.from('items').update(itemToRow(patch)).eq('id', id);
    if (error) throw error;
  }

  async listCategoryPaths(ownerId: string) {
    const { data, error } = await this.db.from('categories').select('name, parent:parent_id(name)').eq('owner_id', ownerId).not('parent_id', 'is', null);
    if (error) throw error;
    return (data ?? []).map((r: any) => `${r.parent.name} › ${r.name}`).sort();
  }

  async findCategory(ownerId: string, parentId: string | null, key: string) {
    let q = this.db.from('categories').select('*').eq('owner_id', ownerId).eq('key', key);
    q = parentId ? q.eq('parent_id', parentId) : q.is('parent_id', null);
    const { data, error } = await q.maybeSingle();
    if (error) throw error;
    return data ? toCategory(data) : null;
  }

  async insertCategory(ownerId: string, name: string, key: string, parentId: string | null) {
    const { data, error } = await this.db.from('categories').insert({ owner_id: ownerId, name, key, parent_id: parentId }).select('*').single();
    if (error?.code === '23505') {
      const found = await this.findCategory(ownerId, parentId, key);
      if (found) return found;
    }
    if (error) throw error;
    return toCategory(data);
  }

  async setItemCategory(itemId: string, categoryId: string) {
    const del = await this.db.from('item_categories').delete().eq('item_id', itemId);
    if (del.error) throw del.error;
    const { error } = await this.db.from('item_categories').insert({ item_id: itemId, category_id: categoryId });
    if (error) throw error;
  }

  async listPendingItemIds(limit: number) {
    const { data, error } = await this.db.from('items').select('id').eq('classification_status', 'pending').order('captured_at', { ascending: false }).limit(limit);
    if (error) throw error;
    return (data ?? []).map((r: any) => r.id as string);
  }
}
