import Link from 'next/link';
import { Header } from '@/components/Header';
import { ItemCard, ItemRow, CategoryPill } from '@/components/ItemCard';
import { getRediscover, getRecent, getCategoryCounts } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [rediscover, recent, categories] = await Promise.all([getRediscover(4), getRecent(5), getCategoryCounts()]);
  const empty = !recent.length;

  return (
    <>
      <Header active="accueil" />
      <main className="container" style={{ paddingTop: 36, paddingBottom: 56, display: 'flex', flexDirection: 'column', gap: 'var(--space-11)' }}>
        {empty ? (
          <section style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 560 }}>
            <h1 className="page-title">Ton étagère est vide</h1>
            <p>Connecte YouTube, Spotify ou Reddit, installe l’extension ou le Raccourci iPhone : ce que tu aimes arrivera ici tout seul.</p>
            <Link href="/settings" className="btn" style={{ alignSelf: 'flex-start' }}>Ouvrir les réglages</Link>
          </section>
        ) : (
          <section style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
              <h1 className="page-title">À redécouvrir</h1>
              <span className="meta">Mis de côté il y a plus de 3 mois · <Link href="/" style={{ color: 'var(--accent-strong)', fontWeight: 600 }}>Mélanger</Link></span>
            </div>
            {rediscover.length ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--space-5)' }}>
                {rediscover.map((it) => <ItemCard key={it.id} item={it} />)}
              </div>
            ) : (
              <p className="meta">Rien à redécouvrir pour l’instant : tes contenus ont moins de 3 mois.</p>
            )}
          </section>
        )}

        {!empty && (
          <section style={{ display: 'flex', flexWrap: 'wrap', gap: 40 }}>
            <div style={{ flex: '999 1 560px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <h2 className="section-title" style={{ marginBottom: 8 }}>Derniers ajouts</h2>
              {recent.map((it) => <ItemRow key={it.id} item={it} />)}
            </div>
            <aside style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <h2 className="section-title" style={{ marginBottom: 8 }}>Catégories</h2>
              {categories.length ? categories.map((c) => <CategoryPill key={c.slug} name={c.name} count={c.count} href={`/c/${c.slug}`} />)
                : <p className="meta">Les catégories apparaissent dès que l’IA a rangé tes premiers contenus.</p>}
            </aside>
          </section>
        )}
      </main>
    </>
  );
}
