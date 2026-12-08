import 'server-only';
import { createServerSupabase } from '@/lib/supabase/server';
import { rowToItem, ITEM_SELECT } from '@/lib/store/supabase';
import { SupabaseStore } from '@/lib/store/supabase';
import { resolveCategory } from '@/lib/classify/categories';
import { pickRediscover, rediscoverBounds, slugify } from '@/lib/queries-core';
import type { Item } from '@/lib/items/types';

/** Requêtes des pages : client de session, donc la RLS limite tout au propriétaire. */
async function db() {
  return createServerSupabase();
}

async function ownerId(): Promise<string> {
  const { data } = await (await db()).auth.getUser();
  if (!data.user) throw new Error('Non connecté');
  return data.user.id;
}

export async function getRediscover(limit = 4): Promise<Item[]> {
  const b = rediscoverBounds(new Date());
  const { data, error } = await (await db())
    .from('items').select(ITEM_SELECT)
    .lt('captured_at', b.capturedBefore)
    .or(`last_viewed_at.is.null,last_viewed_at.lt.${b.viewedBefore}`)
    .order('captured_at', { ascending: false }).limit(300);
  if (error) throw error;
  return pickRediscover((data ?? []).map(rowToItem), new Date(), limit);
}

export async function getRecent(limit = 5): Promise<Item[]> {
  const { data, error } = await (await db()).from('items').select(ITEM_SELECT).order('captured_at', { ascending: false }).limit(limit);
  if (error) throw error;
  return (data ?? []).map(rowToItem);
}

export async function getCategoryCounts() {
  // vue SQL : le comptage se fait en base, sans la limite de 1000 lignes de PostgREST
  const { data, error } = await (await db()).from('category_counts').select('name, item_count');
  if (error) throw error;
  return (data ?? [])
    .map((r: any) => ({ name: r.name as string, slug: slugify(r.name), count: r.item_count as number }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'fr'));
}

/** Éléments d'une catégorie de niveau 1 (par slug), avec la liste de ses sous-catégories. */
export async function getCategory(slug: string) {
  const s = await db();
  const { data: tops, error } = await s.from('categories').select('id, name').is('parent_id', null);
  if (error) throw error;
  const top = (tops ?? []).find((t) => slugify(t.name) === slug);
  if (!top) return null;
  const { data: subs, error: subErr } = await s.from('categories').select('id, name').eq('parent_id', top.id).order('name');
  if (subErr) throw subErr;
  const subIds = (subs ?? []).map((c) => c.id);
  if (!subIds.length) return { name: top.name as string, subcategories: [] as string[], items: [] as Item[] };
  // jointure interne filtrée par sous-catégorie : quelques ids dans l'URL, quel que soit le nombre d'éléments
  const { data: rows, error: itemsErr } = await s
    .from('items')
    .select('*, item_categories!inner(category_id, categories(name, parent:parent_id(name)))')
    .in('item_categories.category_id', subIds)
    .order('captured_at', { ascending: false })
    .limit(500);
  if (itemsErr) throw itemsErr;
  return { name: top.name as string, subcategories: (subs ?? []).map((c) => c.name as string), items: (rows ?? []).map(rowToItem) };
}

export async function getItem(id: string): Promise<Item | null> {
  const { data, error } = await (await db()).from('items').select(ITEM_SELECT).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? rowToItem(data) : null;
}

export async function markViewed(id: string) {
  await (await db()).from('items').update({ last_viewed_at: new Date().toISOString() }).eq('id', id);
}

export async function search(q: string): Promise<Item[]> {
  const term = q.trim().replace(/[%,()]/g, ' ');
  if (!term) return [];
  const { data, error } = await (await db())
    .from('items').select(ITEM_SELECT)
    .or(`title.ilike.%${term}%,description.ilike.%${term}%,author.ilike.%${term}%,shared_text.ilike.%${term}%`)
    .order('captured_at', { ascending: false }).limit(60);
  if (error) throw error;
  return (data ?? []).map(rowToItem);
}

/** Correction manuelle de la catégorie depuis la fiche. */
export async function setItemCategory(id: string, path: [string, string]) {
  const s = await db();
  const store = new SupabaseStore(s);
  const categoryId = await resolveCategory(store, await ownerId(), path);
  await store.setItemCategory(id, categoryId);
  await store.updateItem(id, { classificationStatus: 'done' });
}

export async function getImportProgress() {
  const s = await db();
  const count = async (status: string) =>
    (await s.from('items').select('id', { count: 'exact', head: true }).eq('classification_status', status)).count ?? 0;
  const [pending, done, failed] = await Promise.all([count('pending'), count('done'), count('failed')]);
  return { pending, done, failed };
}
