import Link from 'next/link';
import { notFound } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { Header } from '@/components/Header';
import { Thumb } from '@/components/ItemCard';
import { getItem, markViewed, setItemCategory } from '@/lib/queries';
import { embedUrl, SOURCE_LABEL } from '@/lib/embed';
import { formatSaved } from '@/lib/format';
import { slugify } from '@/lib/queries-core';

export const dynamic = 'force-dynamic';

export default async function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = await getItem(id);
  if (!item) notFound();
  await markViewed(id);
  const embed = embedUrl(item);

  async function changeCategory(form: FormData) {
    'use server';
    const top = String(form.get('top') ?? '').trim();
    const sub = String(form.get('sub') ?? '').trim();
    if (top && sub) {
      await setItemCategory(id, [top, sub]);
      revalidatePath(`/i/${id}`);
    }
  }

  return (
    <>
      <Header />
      <main className="container" style={{ paddingTop: 36, paddingBottom: 56, maxWidth: 860, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <Link href={item.categoryPath ? `/c/${slugify(item.categoryPath[0])}` : '/'} className="meta">
          ← {item.categoryPath ? item.categoryPath.join(' › ') : 'Accueil'}
        </Link>
        <h1 className="page-title">{item.title ?? item.url}</h1>
        <div className="meta">{SOURCE_LABEL[item.source]}{item.author ? ` · ${item.author}` : ''} · {formatSaved(item.capturedAt)}</div>

        {embed ? (
          <iframe src={embed} title={item.title ?? 'Lecteur'} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen loading="lazy"
            style={{ width: '100%', aspectRatio: item.source === 'youtube' ? '16 / 9' : undefined, height: item.source === 'youtube' ? undefined : item.source === 'spotify' ? 152 : 166, border: 0, borderRadius: 'var(--radius-lg)' }} />
        ) : (
          <div style={{ maxWidth: 520 }}><Thumb item={item} /></div>
        )}

        {item.description && <p style={{ margin: 0 }}>{item.description}</p>}
        {item.sharedText && item.sharedText !== item.title && <p className="meta" style={{ margin: 0 }}>Note : {item.sharedText}</p>}
        {item.tags.length > 0 && <div className="meta">{item.tags.map((t) => `#${t}`).join('  ')}</div>}

        <a href={item.url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost" style={{ alignSelf: 'flex-start' }}>
          Ouvrir sur {SOURCE_LABEL[item.source]}
        </a>

        <details style={{ borderTop: '1px solid var(--line)', paddingTop: 16 }}>
          <summary className="meta" style={{ cursor: 'pointer' }}>Changer de catégorie</summary>
          <form action={changeCategory} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            <label className="meta" htmlFor="top">Thème</label>
            <input id="top" name="top" className="input" style={{ maxWidth: 200 }} defaultValue={item.categoryPath?.[0]} required />
            <label className="meta" htmlFor="sub">Sous-thème</label>
            <input id="sub" name="sub" className="input" style={{ maxWidth: 220 }} defaultValue={item.categoryPath?.[1]} required />
            <button className="btn" type="submit">Enregistrer</button>
          </form>
        </details>
      </main>
    </>
  );
}
