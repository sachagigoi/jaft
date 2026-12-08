import type { Category, Store } from '@/lib/store/types';

export function categoryKey(name: string): string {
  return name.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function displayName(name: string): string {
  const n = name.replace(/\s+/g, ' ').trim();
  return n.charAt(0).toUpperCase() + n.slice(1);
}

/** Trouve ou crée « Parent › Enfant » et renvoie l'id de la catégorie enfant. */
export async function resolveCategory(store: Store, ownerId: string, path: [string, string]): Promise<string> {
  let parentId: string | null = null;
  let id = '';
  for (const raw of path) {
    const key = categoryKey(raw);
    if (!key) throw new Error('Nom de catégorie vide');
    const found = await store.findCategory(ownerId, parentId, key);
    const cat: Category = found ?? (await store.insertCategory(ownerId, displayName(raw), key, parentId));
    parentId = cat.id;
    id = cat.id;
  }
  return id;
}
