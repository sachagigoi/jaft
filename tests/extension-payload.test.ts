import { describe, it, expect } from 'vitest';
// @ts-expect-error module JS de l'extension (sans types)
import { buildPayload } from '../extension/lib/payload.js';

describe('buildPayload', () => {
  it('reprend le titre et les balises OG lus dans la page', () => {
    expect(buildPayload('https://www.instagram.com/reel/XYZ/', { title: 'Reel de @chef', ogDescription: 'Focaccia', ogImage: 'https://cdn/x.jpg' })).toEqual({
      url: 'https://www.instagram.com/reel/XYZ/',
      origin: 'extension',
      meta: { title: 'Reel de @chef', description: 'Focaccia', image: 'https://cdn/x.jpg' },
    });
  });

  it('fonctionne sans métadonnées de page (favori)', () => {
    expect(buildPayload('https://example.com/a')).toEqual({ url: 'https://example.com/a', origin: 'extension', meta: {} });
  });

  it('ignore les pages internes du navigateur', () => {
    expect(buildPayload('chrome://extensions')).toBeNull();
    expect(buildPayload('about:blank')).toBeNull();
    expect(buildPayload('edge://settings')).toBeNull();
    expect(buildPayload('file:///Users/x/a.pdf')).toBeNull();
  });
});
