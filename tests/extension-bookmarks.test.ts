import { describe, it, expect } from 'vitest';
// @ts-expect-error module JS de l'extension (sans types)
import { collectBookmarks } from '../extension/lib/bookmarks.js';

const NOW = Date.parse('2026-12-08T12:00:00Z');
const day = 86400000;

describe('collectBookmarks', () => {
  it('aplatit l’arbre, garde les favoris http(s) des 2 dernières années, du plus récent au plus ancien', () => {
    const tree = [{ id: '0', children: [
      { id: '1', title: 'Barre', children: [
        { id: 'a', title: 'Recette', url: 'https://ex.com/recette', dateAdded: NOW - 10 * day },
        { id: 'b', title: 'Vieux', url: 'https://ex.com/vieux', dateAdded: NOW - 800 * day },
        { id: 'c', title: 'Dossier', children: [{ id: 'd', title: 'Vidéo', url: 'https://youtu.be/x', dateAdded: NOW - 2 * day }] },
        { id: 'e', title: 'Interne', url: 'chrome://flags', dateAdded: NOW - day },
      ] },
    ] }];
    expect(collectBookmarks(tree, NOW - 730 * day)).toEqual([
      { url: 'https://youtu.be/x', origin: 'extension', meta: { title: 'Vidéo' }, capturedAt: new Date(NOW - 2 * day).toISOString() },
      { url: 'https://ex.com/recette', origin: 'extension', meta: { title: 'Recette' }, capturedAt: new Date(NOW - 10 * day).toISOString() },
    ]);
  });
});
