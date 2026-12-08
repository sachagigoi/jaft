import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { requireUser, UnauthorizedError } from '@/lib/auth';
import { PROVIDERS, isProvider } from '@/lib/sync/providers';
import { ConnectionStore } from '@/lib/store/connections';
import { createServiceSupabase } from '@/lib/supabase/server';

const redirectUri = (origin: string, provider: string) => `${process.env.APP_URL ?? origin}/api/connect/${provider}`;

/**
 * Sans `code` : redirige vers l'écran d'autorisation du fournisseur.
 * Avec `code` (retour OAuth) : échange le code et enregistre la connexion.
 */
export async function GET(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  if (!isProvider(provider)) return NextResponse.json({ error: 'fournisseur inconnu' }, { status: 404 });
  let userId: string;
  try {
    ({ userId } = await requireUser(req));
  } catch (e) {
    if (e instanceof UnauthorizedError) return NextResponse.redirect(new URL('/login', req.url));
    throw e;
  }
  const cfg = PROVIDERS[provider].oauth;
  const url = new URL(req.url);
  const jar = await cookies();
  const cookieName = `oauth_state_${provider}`;

  const code = url.searchParams.get('code');
  if (!code) {
    const state = randomBytes(16).toString('hex');
    jar.set(cookieName, state, { httpOnly: true, secure: true, sameSite: 'lax', maxAge: 600, path: '/api/connect' });
    const auth = new URL(cfg.authorizeUrl);
    auth.search = new URLSearchParams({
      client_id: cfg.clientId(), response_type: 'code', redirect_uri: redirectUri(url.origin, provider), state,
      ...(cfg.scope ? { scope: cfg.scope } : {}), ...cfg.extraParams,
    }).toString();
    return NextResponse.redirect(auth);
  }

  const expected = jar.get(cookieName)?.value;
  jar.delete(cookieName);
  if (!expected || url.searchParams.get('state') !== expected) {
    return NextResponse.redirect(new URL('/settings?erreur=etat', req.url));
  }

  const body = new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirectUri(url.origin, provider) });
  const headers: Record<string, string> = { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'web:jaft:1.0' };
  if (cfg.basicAuth) headers.authorization = `Basic ${Buffer.from(`${cfg.clientId()}:${cfg.clientSecret()}`).toString('base64')}`;
  else { body.set('client_id', cfg.clientId()); body.set('client_secret', cfg.clientSecret()); }
  const res = await fetch(cfg.tokenUrl, { method: 'POST', headers, body });
  if (!res.ok) return NextResponse.redirect(new URL(`/settings?erreur=${provider}`, req.url));
  const j = await res.json();
  await new ConnectionStore(createServiceSupabase()).upsert(userId, provider, {
    accessToken: j.access_token,
    refreshToken: j.refresh_token,
    expiresAt: j.expires_in ? new Date(Date.now() + j.expires_in * 1000).toISOString() : undefined,
  });
  return NextResponse.redirect(new URL(`/settings?connecte=${provider}`, req.url));
}
