import { describe, it, expect, vi } from 'vitest';
import { ingestItem } from '@/lib/items/ingest';
import { memoryStore } from './helpers/memoryStore';

const owner = 'owner-1';

describe('ingestItem', () => {
  it('ne crée qu’un élément pour deux variantes de la même URL', async () => {
    const store = memoryStore();
    const onCreated = vi.fn();
    const a = await ingestItem({ url: 'https://youtu.be/abc?si=1', origin: 'sync' }, { store, ownerId: owner, onCreated });
    const b = await ingestItem({ url: 'https://www.youtube.com/watch?v=abc', origin: 'extension' }, { store, ownerId: owner, onCreated });
    expect(a.created).toBe(true);
    expect(b).toEqual({ id: a.id, created: false });
    expect(store.items.size).toBe(1);
    expect(onCreated).toHaveBeenCalledTimes(1);
    expect(onCreated).toHaveBeenCalledWith(a.id);
  });

  it('enregistre source, origine, métadonnées fournies et texte partagé', async () => {
    const store = memoryStore();
    const r = await ingestItem(
      { url: 'https://www.instagram.com/reel/XYZ/?igsh=1', origin: 'shortcut', text: 'trop bien', meta: { title: 'Un reel' }, capturedAt: '2025-03-01T10:00:00Z' },
      { store, ownerId: owner, onCreated: () => {} },
    );
    expect(store.items.get(r.id)).toMatchObject({
      source: 'instagram', captureOrigin: 'shortcut', title: 'Un reel', sharedText: 'trop bien',
      capturedAt: '2025-03-01T10:00:00Z', classificationStatus: 'pending', platformId: 'XYZ',
    });
  });

  it('ne fait pas échouer l’ingestion si le déclencheur onCreated plante', async () => {
    const store = memoryStore();
    const r = await ingestItem({ url: 'https://example.com/a', origin: 'extension' }, { store, ownerId: owner, onCreated: () => { throw new Error('boom'); } });
    expect(r.created).toBe(true);
  });
});
