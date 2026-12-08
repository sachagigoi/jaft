import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Header } from '@/components/Header';
import { ItemCard } from '@/components/ItemCard';
import { MusicQueue } from '@/components/MusicQueue';
import { getCategory } from '@/lib/queries';
import { embedUrl, SOURCE_LABEL } from '@/lib/embed';
import type { Item, MediaType } from '@/lib/items/types';

export const dynamic = 'force-dynamic';

const TYPES: { key: MediaType | 'tout'; label: string }[] = [
  { key: 'tout', label: 'Tout' }, { key: 'music', label: 'Musique' }, { key: 'video', label: 'Vidéos' }, { key: 'post', label: 'Posts' }, { key: 'article', label: 'Articles' },
];

export default async function CategoryPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ sous?: string; type?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const cat = await getCategory(slug);
  if (!cat) notFound();

  const filtered = cat.items.filter((it: Item) =>
    (!sp.sous || it.categoryPath?.[1] === sp.sous) && (!sp.type || sp.type === 'tout' || it.mediaType === sp.type));
  const queue = filtered
    .filter((it) => it.mediaType === 'music' || (it.source === 'youtube' && cat.name.toLowerCase() === 'musique'))
    .map((it) => ({ id: it.id, title: it.title ?? it.url, source: SOURCE_LABEL[it.source], embed: embedUrl(it) }))
    .filter((q): q is { id: string; title: string; source: string; embed: string } => !!q.embed);
  const qs = (o: Record<string, string | undefined>) => {
    const p = new URLSearchParams(Object.entries({ sous: sp.sous, type: sp.type, ...o }).filter(([, v]) => v) as [string, string][]);
    const s = p.toString();
    return s ? `?${s}` : '';
  };
  const chip = (active: boolean): React.CSSProperties => ({
    fontSize: 13, borderRadius: 999, padding: '6px 12px', border: `1px solid ${active ? 'var(--ink)' : 'var(--line)'}`,
    background: active ? 'var(--ink)' : 'var(--surface)', color: active ? '#FFFFFF' : 'var(--ink)',
  });

  return (
    <>
      <Header active={slug === 'musique' ? 'musique' : undefined} />
      <main className="container" style={{ paddingTop: 36, paddingBottom: 56, display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <Link href="/" className="meta">← Accueil</Link>
          <h1 className="page-title">{cat.name}</h1>
          <span className="meta">{cat.items.length} contenu{cat.items.length > 1 ? 's' : ''}</span>
        </div>

        <nav aria-label="Sous-catégories" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Link href={qs({ sous: undefined })} style={chip(!sp.sous)}>Toutes</Link>
          {cat.subcategories.map((s) => <Link key={s} href={qs({ sous: s })} style={chip(sp.sous === s)}>{s}</Link>)}
        </nav>
        <nav aria-label="Types" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {TYPES.map((t) => <Link key={t.key} href={qs({ type: t.key === 'tout' ? undefined : t.key })} style={chip((sp.type ?? 'tout') === t.key)}>{t.label}</Link>)}
        </nav>

        {queue.length > 0 && <MusicQueue tracks={queue} />}

        {filtered.length ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--space-5)' }}>
            {filtered.map((it) => <ItemCard key={it.id} item={it} />)}
          </div>
        ) : <p className="meta">Rien ici avec ces filtres.</p>}
      </main>
    </>
  );
}
