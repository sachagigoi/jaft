/** Construit le corps envoyé à POST /api/items. Renvoie null pour les pages qu'on ne capture pas. */
export function buildPayload(url, doc) {
  if (!/^https?:\/\//i.test(url || '')) return null;
  const meta = {};
  if (doc?.title) meta.title = doc.title;
  if (doc?.ogDescription) meta.description = doc.ogDescription;
  if (doc?.ogImage) meta.image = doc.ogImage;
  return { url, origin: 'extension', meta };
}
