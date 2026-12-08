import { Header } from '@/components/Header';
import { PROVIDERS } from '@/lib/sync/providers';
import { ConnectionStore } from '@/lib/store/connections';
import { createServiceSupabase, createServerSupabase } from '@/lib/supabase/server';
import { getImportProgress } from '@/lib/queries';
import { formatSaved } from '@/lib/format';
import type { ProviderName } from '@/lib/sync/run';

export const dynamic = 'force-dynamic';

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ connecte?: string; erreur?: string }> }) {
  const sp = await searchParams;
  const { data } = await (await createServerSupabase()).auth.getUser();
  const conns = data.user ? await new ConnectionStore(createServiceSupabase()).list(data.user.id) : [];
  const progress = await getImportProgress();
  const total = progress.pending + progress.done + progress.failed;

  return (
    <>
      <Header active="reglages" />
      <main className="container" style={{ paddingTop: 36, paddingBottom: 56, maxWidth: 760, display: 'flex', flexDirection: 'column', gap: 'var(--space-11)' }}>
        <h1 className="page-title">Réglages</h1>
        {sp.connecte && <p role="status">{PROVIDERS[sp.connecte as ProviderName]?.label ?? sp.connecte} est connecté. La première synchro importe les 2 dernières années.</p>}
        {sp.erreur && <p role="alert" style={{ color: 'var(--accent-strong)' }}>La connexion n’a pas abouti, réessaie.</p>}

        <section style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <h2 className="section-title" style={{ marginBottom: 8 }}>Comptes synchronisés</h2>
          {(Object.keys(PROVIDERS) as ProviderName[]).map((p) => {
            const def = PROVIDERS[p];
            const c = conns.find((x) => x.provider === p);
            const state = !def.available() ? 'Non disponible (accès API non configuré)'
              : !c ? 'Non connecté'
              : c.status === 'needs_reauth' ? 'Accès expiré : reconnecte le compte'
              : c.lastSyncAt ? `Synchronisé · ${formatSaved(c.lastSyncAt, true)}` : 'Connecté · en attente de la première synchro';
            return (
              <div key={p} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 0', borderTop: '1px solid var(--line)' }}>
                <div style={{ flex: 1 }}>
                  <div className="item-title">{def.label}</div>
                  <div className="meta" style={c?.status === 'needs_reauth' ? { color: 'var(--accent-strong)' } : undefined}>{state}</div>
                </div>
                {def.available() && (
                  <a className={c && c.status === 'ok' ? 'btn btn-ghost' : 'btn'} href={`/api/connect/${p}`}>{c ? 'Reconnecter' : 'Connecter'}</a>
                )}
              </div>
            );
          })}
        </section>

        <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h2 className="section-title">Classement par l’IA</h2>
          <p className="meta" style={{ margin: 0 }}>{progress.done} rangés sur {total}{progress.pending ? ` · ${progress.pending} en attente` : ''}{progress.failed ? ` · ${progress.failed} en échec` : ''}</p>
          {total > 0 && (
            <div role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={progress.done} aria-label="Progression du classement"
              style={{ height: 8, background: 'var(--surface-muted)', borderRadius: 999, overflow: 'hidden' }}>
              <div style={{ width: `${Math.round((progress.done / total) * 100)}%`, height: '100%', background: 'var(--accent)' }} />
            </div>
          )}
        </section>

        <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h2 className="section-title">Extension et Raccourci iPhone</h2>
          <p style={{ margin: 0 }}>Ils s’authentifient avec ta clé personnelle (variable <code>RAYON_API_TOKEN</code> sur Vercel). Colle-la dans les options de l’extension et dans le Raccourci ; elle n’est jamais affichée ici.</p>
          <p className="meta" style={{ margin: 0 }}>Adresse de l’app à renseigner : {process.env.APP_URL ?? 'l’URL de ton déploiement Vercel'}</p>
        </section>
      </main>
    </>
  );
}
