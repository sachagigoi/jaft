import { Header } from '@/components/Header';
import { ItemRow } from '@/components/ItemCard';
import { SearchBox } from '@/components/SearchBox';
import { search } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await searchParams;
  const results = q ? await search(q) : [];
  return (
    <>
      <Header />
      <main className="container" style={{ paddingTop: 36, paddingBottom: 56, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h1 className="page-title">Recherche</h1>
        <SearchBox defaultValue={q} />
        {q && <p className="meta">{results.length} résultat{results.length > 1 ? 's' : ''} pour « {q} »</p>}
        <div>{results.map((it) => <ItemRow key={it.id} item={it} />)}</div>
      </main>
    </>
  );
}
