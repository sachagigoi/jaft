import { buildPayload } from './payload.js';

/** Favoris existants ajoutés depuis `sinceMs`, prêts à envoyer (du plus récent au plus ancien). */
export function collectBookmarks(tree, sinceMs) {
  const out = [];
  const walk = (nodes) => {
    for (const n of nodes ?? []) {
      if (n.children) walk(n.children);
      else if (n.url && (n.dateAdded ?? 0) >= sinceMs) {
        const p = buildPayload(n.url, { title: n.title });
        if (p) out.push({ ...p, capturedAt: new Date(n.dateAdded).toISOString() });
      }
    }
  };
  walk(tree);
  return out.sort((a, b) => (a.capturedAt < b.capturedAt ? 1 : -1));
}
