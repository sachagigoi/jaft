import { describe, it, expect } from 'vitest';
import { normalizeUrl } from '@/lib/items/normalize';

describe('normalizeUrl', () => {
  it('ramène youtu.be et youtube.com/watch au même identifiant', () => {
    const a = normalizeUrl('https://youtu.be/abc?si=x');
    const b = normalizeUrl('https://www.youtube.com/watch?v=abc&utm_source=y');
    expect(a).toMatchObject({ source: 'youtube', platformId: 'abc' });
    expect(b).toMatchObject({ source: 'youtube', platformId: 'abc' });
    expect(a.normalizedUrl).toBe(b.normalizedUrl);
  });

  it('reconnaît les shorts et m.youtube.com', () => {
    expect(normalizeUrl('https://m.youtube.com/shorts/xyz?feature=share')).toMatchObject({ source: 'youtube', platformId: 'xyz' });
  });

  it('extrait l’identifiant Spotify même avec /intl-fr/ et ?si=', () => {
    const r = normalizeUrl('https://open.spotify.com/intl-fr/track/4uLU6hMCjMI75M1A2tKUQC?si=abc');
    expect(r).toMatchObject({ source: 'spotify', platformId: '4uLU6hMCjMI75M1A2tKUQC' });
    expect(r.normalizedUrl).toBe('https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC');
  });

  it('retire la query string d’un post Reddit', () => {
    const r = normalizeUrl('https://www.reddit.com/r/france/comments/1abc/titre/?utm_source=share&utm_medium=ios');
    expect(r.source).toBe('reddit');
    expect(r.normalizedUrl).toBe('https://www.reddit.com/r/france/comments/1abc/titre');
  });

  it('reconnaît un reel Instagram et retire igsh', () => {
    const r = normalizeUrl('https://www.instagram.com/reel/XYZ/?igsh=MWQ');
    expect(r).toMatchObject({ source: 'instagram', platformId: 'XYZ' });
    expect(r.normalizedUrl).toBe('https://www.instagram.com/reel/XYZ');
  });

  it('reconnaît SoundCloud', () => {
    expect(normalizeUrl('https://soundcloud.com/artiste/morceau?si=1&utm_source=x').normalizedUrl).toBe('https://soundcloud.com/artiste/morceau');
  });

  it('nettoie une URL web inconnue (utm, fragment, slash final) en gardant les autres paramètres', () => {
    const r = normalizeUrl('https://Example.com/article/?id=3&utm_campaign=z&fbclid=k#section');
    expect(r).toEqual({ source: 'web', normalizedUrl: 'https://example.com/article?id=3' });
  });

  it('refuse ce qui n’est pas une URL http(s)', () => {
    expect(() => normalizeUrl('javascript:alert(1)')).toThrow();
    expect(() => normalizeUrl('pas une url')).toThrow();
  });
});
