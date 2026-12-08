import { describe, it, expect } from 'vitest';
import { isRediscoverable, pickRediscover, countByTopCategory, slugify } from '@/lib/queries-core';

const NOW = new Date('2026-12-08T12:00:00Z');
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86400000).toISOString();

describe('isRediscoverable', () => {
  it('exclut un élément de moins de 3 mois', () => {
    expect(isRediscoverable({ capturedAt: daysAgo(60) }, NOW)).toBe(false);
    expect(isRediscoverable({ capturedAt: daysAgo(100) }, NOW)).toBe(true);
  });
  it('exclut un élément vu dans les 7 derniers jours', () => {
    expect(isRediscoverable({ capturedAt: daysAgo(200), lastViewedAt: daysAgo(3) }, NOW)).toBe(false);
    expect(isRediscoverable({ capturedAt: daysAgo(200), lastViewedAt: daysAgo(30) }, NOW)).toBe(true);
  });
});

describe('pickRediscover', () => {
  it('renvoie au plus `limit` éléments redécouvrables, jamais vus en premier', () => {
    const items = [
      { id: 'recent', capturedAt: daysAgo(10) },
      { id: 'vu', capturedAt: daysAgo(300), lastViewedAt: daysAgo(40) },
      { id: 'jamais1', capturedAt: daysAgo(200) },
      { id: 'jamais2', capturedAt: daysAgo(150) },
      { id: 'jamais3', capturedAt: daysAgo(120) },
    ];
    const r = pickRediscover(items, NOW, 3, () => 0.5);
    expect(r.map((i) => i.id).sort()).toEqual(['jamais1', 'jamais2', 'jamais3']);
    expect(pickRediscover(items, NOW, 10, () => 0.5).map((i) => i.id)).not.toContain('recent');
  });
});

describe('countByTopCategory', () => {
  it('regroupe par catégorie de niveau 1, triées par nombre décroissant', () => {
    const r = countByTopCategory([['Musique', 'House'], ['Musique', 'Ambient'], ['Cuisine', 'Rapide'], ['Musique', 'House']]);
    expect(r).toEqual([{ name: 'Musique', slug: 'musique', count: 3 }, { name: 'Cuisine', slug: 'cuisine', count: 1 }]);
  });
});

describe('slugify', () => {
  it('produit un slug sans accents', () => {
    expect(slugify('Électro & Pop')).toBe('electro-pop');
  });
});
