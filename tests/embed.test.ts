import { describe, it, expect } from 'vitest';
import { embedUrl } from '@/lib/embed';

describe('embedUrl', () => {
  it('YouTube → youtube-nocookie', () => {
    expect(embedUrl({ source: 'youtube', platformId: 'abc', normalizedUrl: 'https://www.youtube.com/watch?v=abc' })).toBe('https://www.youtube-nocookie.com/embed/abc');
  });
  it('Spotify track → lecteur embed', () => {
    expect(embedUrl({ source: 'spotify', platformId: 'T1', normalizedUrl: 'https://open.spotify.com/track/T1' })).toBe('https://open.spotify.com/embed/track/T1');
  });
  it('SoundCloud → widget avec l’URL encodée', () => {
    expect(embedUrl({ source: 'soundcloud', normalizedUrl: 'https://soundcloud.com/a/b' })).toBe('https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fa%2Fb&visual=false');
  });
  it('Instagram, Reddit, web → pas de lecteur', () => {
    expect(embedUrl({ source: 'instagram', normalizedUrl: 'https://www.instagram.com/reel/X' })).toBeNull();
    expect(embedUrl({ source: 'web', normalizedUrl: 'https://ex.com' })).toBeNull();
  });
});
