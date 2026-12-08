import { describe, it, expect } from 'vitest';
import { classifyItem, type CallModel } from '@/lib/classify/classify';
import { resolveCategory, categoryKey } from '@/lib/classify/categories';
import { enrichAndClassify, MAX_ATTEMPTS } from '@/lib/classify/run';
import { memoryStore } from './helpers/memoryStore';

const owner = 'owner-1';
const item = { title: 'Live set house mélodique', source: 'youtube' as const, mediaType: 'video' as const };

describe('categoryKey', () => {
  it('ignore casse, accents et espaces en trop', () => {
    expect(categoryKey('  Électro   Pop ')).toBe(categoryKey('electro pop'));
  });
});

describe('classifyItem', () => {
  it('envoie la liste des catégories existantes dans le prompt et renvoie la catégorie', async () => {
    let seen = '';
    const call: CallModel = async (_sys, user) => { seen = user; return { category: ['Musique', 'House'], tags: ['live'] }; };
    const r = await classifyItem(item, ['Musique › House', 'Cuisine › Rapide'], call);
    expect(seen).toContain('Musique › House');
    expect(seen).toContain('Cuisine › Rapide');
    expect(r).toEqual({ category: ['Musique', 'House'], tags: ['live'] });
  });

  it('rejette une réponse mal formée', async () => {
    const call: CallModel = async () => ({ category: 'Musique' });
    await expect(classifyItem(item, [], call)).rejects.toThrow();
  });
});

describe('resolveCategory', () => {
  it('réutilise « Musique › House » quand le modèle répond « musique › house »', async () => {
    const store = memoryStore();
    const id1 = await resolveCategory(store, owner, ['Musique', 'House']);
    const id2 = await resolveCategory(store, owner, ['musique', ' house ']);
    expect(id2).toBe(id1);
    expect(await store.listCategoryPaths(owner)).toEqual(['Musique › House']);
  });
});

describe('enrichAndClassify', () => {
  it('enrichit, classe et passe l’élément à done', async () => {
    const store = memoryStore();
    const it0 = await store.insertItem({ ownerId: owner, source: 'instagram', url: 'https://www.instagram.com/reel/X', normalizedUrl: 'https://www.instagram.com/reel/X', capturedAt: '2025-01-01T00:00:00Z', captureOrigin: 'shortcut', sharedText: 'focaccia maison' });
    const failingFetch = (async () => { throw new TypeError('offline'); }) as unknown as typeof fetch;
    await enrichAndClassify(it0.id, { store, callModel: async () => ({ category: ['Cuisine', 'Boulange'], tags: [] }), fetchImpl: failingFetch });
    const after = await store.getItem(it0.id);
    expect(after).toMatchObject({ classificationStatus: 'done', title: 'focaccia maison', mediaType: 'post', categoryPath: ['Cuisine', 'Boulange'] });
  });

  it('JSON invalide du modèle : reste pending, pas d’exception, tentative comptée', async () => {
    const store = memoryStore();
    const it0 = await store.insertItem({ ownerId: owner, source: 'web', url: 'https://ex.com', normalizedUrl: 'https://ex.com', capturedAt: '2025-01-01T00:00:00Z', captureOrigin: 'extension', title: 'Article' });
    const bad: CallModel = async () => 'pas du json';
    await expect(enrichAndClassify(it0.id, { store, callModel: bad, fetchImpl: (async () => { throw new Error('x'); }) as unknown as typeof fetch })).resolves.toBeUndefined();
    expect(await store.getItem(it0.id)).toMatchObject({ classificationStatus: 'pending', classificationAttempts: 1 });
  });

  it('passe à failed après MAX_ATTEMPTS réponses invalides', async () => {
    const store = memoryStore();
    const it0 = await store.insertItem({ ownerId: owner, source: 'web', url: 'https://ex.com', normalizedUrl: 'https://ex.com', capturedAt: '2025-01-01T00:00:00Z', captureOrigin: 'extension', title: 'Article' });
    await store.updateItem(it0.id, { classificationAttempts: MAX_ATTEMPTS - 1 });
    await enrichAndClassify(it0.id, { store, callModel: async () => ({ category: 'pas un tableau' }), fetchImpl: (async () => { throw new Error('x'); }) as unknown as typeof fetch });
    expect(await store.getItem(it0.id)).toMatchObject({ classificationStatus: 'failed', classificationAttempts: MAX_ATTEMPTS });
  });

  it('une panne de l’API (ou une clé manquante) ne consomme pas de tentative : reste pending', async () => {
    const store = memoryStore();
    const it0 = await store.insertItem({ ownerId: owner, source: 'web', url: 'https://ex.com', normalizedUrl: 'https://ex.com', capturedAt: '2025-01-01T00:00:00Z', captureOrigin: 'extension', title: 'Article' });
    for (let i = 0; i < MAX_ATTEMPTS + 2; i++) {
      await enrichAndClassify(it0.id, { store, callModel: async () => { throw new Error('API down'); }, fetchImpl: (async () => { throw new Error('x'); }) as unknown as typeof fetch });
    }
    expect(await store.getItem(it0.id)).toMatchObject({ classificationStatus: 'pending', classificationAttempts: 0 });
  });
});
