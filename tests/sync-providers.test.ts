import { describe, it, expect } from 'vitest';
import { youtube } from '@/lib/sync/youtube';
import { spotify } from '@/lib/sync/spotify';
import { reddit } from '@/lib/sync/reddit';
import { HttpError } from '@/lib/sync/run';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('youtube.fetchPage', () => {
  it('lit la playlist des « J’aime », date du like et vidéos privées', async () => {
    let calledUrl = '';
    const f = (async (u: string) => {
      calledUrl = u;
      return json({
        nextPageToken: 'P2',
        items: [
          { snippet: { publishedAt: '2026-12-01T10:00:00Z', title: 'Vidéo', resourceId: { videoId: 'abc' } }, status: { privacyStatus: 'public' } },
          { snippet: { publishedAt: '2026-11-01T10:00:00Z', title: 'Private video', resourceId: { videoId: 'zzz' } }, status: { privacyStatus: 'private' } },
        ],
      });
    }) as unknown as typeof fetch;
    const page = await youtube(f).fetchPage('tok');
    expect(calledUrl).toContain('playlistId=LL');
    expect(page).toEqual({
      next: 'P2',
      items: [
        { url: 'https://www.youtube.com/watch?v=abc', likedAt: '2026-12-01T10:00:00Z' },
        { url: 'https://www.youtube.com/watch?v=zzz', likedAt: '2026-11-01T10:00:00Z', unavailable: true },
      ],
    });
  });

  it('transforme un 401 en HttpError', async () => {
    const f = (async () => json({ error: {} }, 401)) as unknown as typeof fetch;
    await expect(youtube(f).fetchPage('tok')).rejects.toBeInstanceOf(HttpError);
  });
});

describe('spotify.fetchPage', () => {
  it('lit les titres likés et la page suivante', async () => {
    const f = (async () => json({
      next: 'https://api.spotify.com/v1/me/tracks?offset=50&limit=50',
      items: [{ added_at: '2026-12-02T08:00:00Z', track: { external_urls: { spotify: 'https://open.spotify.com/track/T1' } } }],
    })) as unknown as typeof fetch;
    const page = await spotify(f).fetchPage('tok');
    expect(page).toEqual({ next: 'https://api.spotify.com/v1/me/tracks?offset=50&limit=50', items: [{ url: 'https://open.spotify.com/track/T1', likedAt: '2026-12-02T08:00:00Z' }] });
  });
});

describe('reddit.fetchPage', () => {
  it('lit les éléments sauvegardés sans date de sauvegarde', async () => {
    const f = (async (u: string) => u.includes('/api/v1/me')
      ? json({ name: 'sacha' })
      : json({ data: { after: 't3_next', children: [{ kind: 't3', data: { permalink: '/r/france/comments/1abc/titre/' } }, { kind: 't1', data: { permalink: '/r/x/comments/2/t/c1/' } }] } })) as unknown as typeof fetch;
    const page = await reddit(f).fetchPage('tok');
    expect(page).toEqual({
      next: 't3_next',
      items: [{ url: 'https://www.reddit.com/r/france/comments/1abc/titre/' }, { url: 'https://www.reddit.com/r/x/comments/2/t/c1/' }],
    });
  });
});
