import { describe, it, expect } from 'vitest';
import { parseItemRequest } from '@/lib/items/request';
import { ingestItem } from '@/lib/items/ingest';
import { memoryStore } from './helpers/memoryStore';

describe('parseItemRequest', () => {
  it('extrait l’URL d’un texte partagé « texte + lien » et garde le texte comme légende', async () => {
    const r = parseItemRequest({ text: 'Regarde ça https://www.instagram.com/reel/XYZ/?igsh=1', origin: 'shortcut' });
    expect(r).toEqual({ ok: true, input: { url: 'https://www.instagram.com/reel/XYZ/?igsh=1', text: 'Regarde ça', origin: 'shortcut' } });
    const store = memoryStore();
    const res = await ingestItem((r as any).input, { store, ownerId: 'o', onCreated: () => {} });
    expect(store.items.get(res.id)).toMatchObject({ source: 'instagram', sharedText: 'Regarde ça' });
  });

  it('url explicite prioritaire, texte conservé', () => {
    expect(parseItemRequest({ url: 'https://youtu.be/a', text: 'note' })).toMatchObject({ ok: true, input: { url: 'https://youtu.be/a', text: 'note', origin: 'extension' } });
  });

  it('le Raccourci peut envoyer la même URL dans url et text : pas de légende redondante', () => {
    expect(parseItemRequest({ url: 'https://youtu.be/a', text: 'https://youtu.be/a', origin: 'shortcut' })).toMatchObject({ ok: true, input: { url: 'https://youtu.be/a', text: undefined } });
  });

  it('refuse un corps sans URL ni lien dans le texte', () => {
    expect(parseItemRequest({ text: 'pas de lien' })).toEqual({ ok: false, error: 'url manquante' });
    expect(parseItemRequest(null)).toEqual({ ok: false, error: 'JSON attendu' });
  });

  it('n’accepte pas une origine « sync » venue de l’extérieur', () => {
    expect(parseItemRequest({ url: 'https://ex.com', origin: 'sync' })).toMatchObject({ ok: true, input: { origin: 'extension' } });
  });

  it('ne garde que les champs texte attendus dans meta', () => {
    expect(parseItemRequest({ url: 'https://ex.com', meta: { title: 'T', image: 42, evil: 'x' } })).toMatchObject({ ok: true, input: { meta: { title: 'T' } } });
  });

  it('accepte une date de capture passée (import des favoris), ignore une date invalide ou future', () => {
    expect(parseItemRequest({ url: 'https://ex.com', capturedAt: '2025-05-01T10:00:00.000Z' })).toMatchObject({ ok: true, input: { capturedAt: '2025-05-01T10:00:00.000Z' } });
    expect((parseItemRequest({ url: 'https://ex.com', capturedAt: 'hier' }) as any).input.capturedAt).toBeUndefined();
    expect((parseItemRequest({ url: 'https://ex.com', capturedAt: '2999-01-01T00:00:00Z' }) as any).input.capturedAt).toBeUndefined();
  });
});
