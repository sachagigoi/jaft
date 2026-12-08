'use client';
import { useState } from 'react';

type Track = { id: string; title: string; source: string; embed: string };

/** File de lecture qui enchaîne YouTube, Spotify et SoundCloud dans une même catégorie (passage manuel au suivant). */
export function MusicQueue({ tracks }: { tracks: Track[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const current = index === null ? null : tracks[index];

  return (
    <section aria-label="File de lecture" style={{ border: '1px solid var(--line)', borderRadius: 'var(--radius-lg)', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <h2 className="section-title" style={{ flex: 1 }}>File musique · {tracks.length}</h2>
        {index === null ? (
          <button className="btn" type="button" onClick={() => setIndex(0)}>Tout écouter</button>
        ) : (
          <>
            <button className="btn btn-ghost" type="button" disabled={index === 0} onClick={() => setIndex(index - 1)}>Précédent</button>
            <button className="btn" type="button" disabled={index >= tracks.length - 1} onClick={() => setIndex(index + 1)}>Suivant</button>
          </>
        )}
      </div>
      {current && (
        <>
          <div className="meta">{index! + 1}/{tracks.length} · {current.source} · <strong style={{ color: 'var(--ink)' }}>{current.title}</strong></div>
          <iframe key={current.id} src={current.embed} title={current.title} allow="autoplay; encrypted-media; picture-in-picture" loading="lazy"
            style={{ width: '100%', height: current.source === 'YouTube' ? 'min(56vw, 420px)' : 166, border: 0, borderRadius: 'var(--radius-md)' }} />
        </>
      )}
    </section>
  );
}
