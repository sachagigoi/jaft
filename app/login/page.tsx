'use client';
import { useState } from 'react';
import { createBrowserSupabase } from '@/lib/supabase/client';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sent' | 'error'>('idle');

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createBrowserSupabase();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback`, shouldCreateUser: false },
    });
    setState(error ? 'error' : 'sent');
  }

  return (
    <main className="container" style={{ maxWidth: 420, paddingTop: 96 }}>
      <h1 className="page-title">Jaft</h1>
      <p className="meta" style={{ marginTop: 8 }}>Connexion par lien envoyé par e-mail.</p>
      <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 24 }}>
        <label htmlFor="email" className="meta">Adresse e-mail</label>
        <input id="email" className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <button className="btn" type="submit">Recevoir le lien</button>
      </form>
      {state === 'sent' && <p style={{ marginTop: 16 }}>Lien envoyé. Ouvre-le sur cet appareil.</p>}
      {state === 'error' && <p style={{ marginTop: 16, color: 'var(--accent-strong)' }}>Impossible d’envoyer le lien.</p>}
    </main>
  );
}
