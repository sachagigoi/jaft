import { describe, it, expect } from 'vitest';
import { enrich } from '@/lib/items/enrich';

type Routes = Record<string, { status?: number; body: string; type?: string }>;

function fakeFetch(routes: Routes): typeof fetch {
  return (async (input: RequestInfo | URL) => {
    const url = String(input);
    const hit = Object.entries(routes).find(([prefix]) => url.startsWith(prefix));
    if (!hit) throw new TypeError('network error');
    const { status = 200, body, type = 'application/json' } = hit[1];
    return new Response(body, { status, headers: { 'content-type': type } });
  }) as typeof fetch;
}

describe('enrich', () => {
  it('YouTube via oEmbed : titre, auteur, miniature, vidéo', async () => {
    const f = fakeFetch({
      'https://www.youtube.com/oembed': { body: JSON.stringify({ title: 'Live set house', author_name: 'DJ X', thumbnail_url: 'https://i.ytimg.com/vi/abc/hq.jpg' }) },
    });
    const m = await enrich('youtube', 'https://www.youtube.com/watch?v=abc', undefined, undefined, f);
    expect(m).toEqual({ title: 'Live set house', author: 'DJ X', image: 'https://i.ytimg.com/vi/abc/hq.jpg', mediaType: 'video' });
  });

  it('Spotify via oEmbed : mediaType music', async () => {
    const f = fakeFetch({ 'https://open.spotify.com/oembed': { body: JSON.stringify({ title: 'Un titre', thumbnail_url: 'https://i.scdn.co/x' }) } });
    const m = await enrich('spotify', 'https://open.spotify.com/track/ID', undefined, undefined, f);
    expect(m).toMatchObject({ title: 'Un titre', image: 'https://i.scdn.co/x', mediaType: 'music' });
  });

  it('page web via les balises OG : article', async () => {
    const html = '<html><head><meta property="og:title" content="Ranger un appart &amp; vivre mieux"><meta property="og:description" content="Dix idées"><meta property="og:image" content="https://ex.com/i.jpg"><meta property="og:type" content="article"></head></html>';
    const f = fakeFetch({ 'https://example.com/a': { body: html, type: 'text/html' } });
    const m = await enrich('web', 'https://example.com/a', undefined, undefined, f);
    expect(m).toEqual({ title: 'Ranger un appart & vivre mieux', description: 'Dix idées', image: 'https://ex.com/i.jpg', mediaType: 'article' });
  });

  it('Instagram sans métadonnées et réseau en échec : ne lève pas, se rabat sur le texte partagé', async () => {
    const f = fakeFetch({});
    await expect(enrich('instagram', 'https://www.instagram.com/reel/XYZ', undefined, 'recette focaccia', f)).resolves.toEqual({ title: 'recette focaccia', mediaType: 'post' });
    await expect(enrich('instagram', 'https://www.instagram.com/reel/XYZ', undefined, undefined, f)).resolves.toEqual({ title: 'Post Instagram', mediaType: 'post' });
  });

  it('YouTube/Spotify/SoundCloud : le titre officiel (oEmbed) prime sur celui lu dans la page', async () => {
    const f = fakeFetch({ 'https://www.youtube.com/oembed': { body: JSON.stringify({ title: 'Live set house', author_name: 'A' }) } });
    const m = await enrich('youtube', 'https://www.youtube.com/watch?v=abc', { title: 'YouTube', description: 'desc page' }, undefined, f);
    expect(m).toMatchObject({ title: 'Live set house', author: 'A', description: 'desc page', mediaType: 'video' });
  });

  it('sans oEmbed (Instagram, web) : les métadonnées fournies par l’extension priment', async () => {
    const html = '<meta property="og:title" content="Titre serveur">';
    const f = fakeFetch({ 'https://example.com/a': { body: html, type: 'text/html' } });
    const m = await enrich('web', 'https://example.com/a', { title: 'Titre page' }, undefined, f);
    expect(m.title).toBe('Titre page');
  });

  it('une réponse HTTP en erreur ne lève pas', async () => {
    const f = fakeFetch({ 'https://example.com/x': { status: 500, body: 'oops', type: 'text/html' } });
    await expect(enrich('web', 'https://example.com/x', undefined, undefined, f)).resolves.toMatchObject({ mediaType: 'other' });
  });
});
