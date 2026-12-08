import Link from 'next/link';
import { SearchBox } from './SearchBox';

export function Header({ active }: { active?: 'accueil' | 'musique' | 'reglages' }) {
  const tab = (key: string, href: string, label: string) => (
    <Link
      href={href}
      aria-current={active === key ? 'page' : undefined}
      style={{
        color: active === key ? 'var(--ink)' : 'var(--ink-muted)',
        borderBottom: active === key ? '2px solid var(--accent)' : '2px solid transparent',
        paddingBottom: 4,
      }}
    >
      {label}
    </Link>
  );
  return (
    <header style={{ borderBottom: '1px solid var(--line)' }}>
      <div className="container" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 24, paddingTop: 18, paddingBottom: 18 }}>
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 20, letterSpacing: '-0.02em' }}>
          <span style={{ width: 26, height: 26, borderRadius: 'var(--radius-sm)', background: 'var(--accent)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M6 4v16M12 4v16M17 5l3 14" /></svg>
          </span>
          Jaft
        </Link>
        <nav aria-label="Principale" style={{ display: 'flex', gap: 22, fontSize: 14, fontWeight: 500 }}>
          {tab('accueil', '/', 'Accueil')}
          {tab('musique', '/c/musique', 'Musique')}
          {tab('reglages', '/settings', 'Réglages')}
        </nav>
        <div style={{ flex: '1 1 200px' }} />
        <SearchBox />
      </div>
    </header>
  );
}
