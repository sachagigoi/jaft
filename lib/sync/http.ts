import { HttpError } from './run';

export async function getJson(f: typeof fetch, url: string, accessToken: string, extraHeaders: Record<string, string> = {}): Promise<any> {
  const res = await f(url, { headers: { authorization: `Bearer ${accessToken}`, ...extraHeaders }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new HttpError(res.status, url.split('?')[0]);
  return res.json();
}

/** Échange un refresh token (OAuth 2, grant refresh_token). */
export async function refreshToken(
  f: typeof fetch,
  tokenUrl: string,
  refresh: string,
  clientId: string,
  clientSecret: string,
  basicAuth = false,
): Promise<{ accessToken: string; refreshToken?: string; expiresAt?: string }> {
  const body = new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refresh });
  const headers: Record<string, string> = { 'content-type': 'application/x-www-form-urlencoded' };
  if (basicAuth) headers.authorization = `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`;
  else { body.set('client_id', clientId); body.set('client_secret', clientSecret); }
  const res = await f(tokenUrl, { method: 'POST', headers, body });
  if (!res.ok) throw new HttpError(res.status, 'refresh');
  const j = await res.json();
  return {
    accessToken: j.access_token,
    refreshToken: j.refresh_token ?? refresh,
    expiresAt: j.expires_in ? new Date(Date.now() + j.expires_in * 1000).toISOString() : undefined,
  };
}
