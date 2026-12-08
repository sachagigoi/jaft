export function SearchBox({ defaultValue = '' }: { defaultValue?: string }) {
  return (
    <form action="/recherche" role="search" style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--surface-muted)', borderRadius: 'var(--radius-md)', padding: '0 12px', minWidth: 220 }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--ink-muted)" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
      <label htmlFor="q" style={{ position: 'absolute', left: -9999 }}>Rechercher</label>
      <input id="q" name="q" type="search" placeholder="Rechercher" defaultValue={defaultValue}
        style={{ border: 0, background: 'transparent', font: 'inherit', fontSize: 14, padding: '9px 0', flex: 1, color: 'var(--ink)', outline: 'none' }} />
    </form>
  );
}
