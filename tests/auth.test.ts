import { describe, it, expect, beforeEach } from 'vitest';
import { requireUser, UnauthorizedError } from '@/lib/auth';

const noSession = async () => null;

describe('requireUser', () => {
  beforeEach(() => {
    process.env.RAYON_API_TOKEN = 'secret-token-123';
    process.env.RAYON_OWNER_ID = 'owner-uuid';
  });

  it('accepte un Bearer valide et renvoie le propriétaire', async () => {
    const req = new Request('http://x/api/items', { headers: { authorization: 'Bearer secret-token-123' } });
    await expect(requireUser(req, { getSessionUserId: noSession })).resolves.toEqual({ userId: 'owner-uuid' });
  });

  it('refuse un Bearer invalide', async () => {
    const req = new Request('http://x/api/items', { headers: { authorization: 'Bearer nope' } });
    await expect(requireUser(req, { getSessionUserId: noSession })).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it('refuse une requête sans en-tête ni session', async () => {
    const req = new Request('http://x/api/items');
    await expect(requireUser(req, { getSessionUserId: noSession })).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it('accepte une session Supabase', async () => {
    const req = new Request('http://x/api/items');
    await expect(requireUser(req, { getSessionUserId: async () => 'owner-uuid' })).resolves.toEqual({ userId: 'owner-uuid' });
  });

  it('refuse un jeton vide même si RAYON_API_TOKEN est vide', async () => {
    process.env.RAYON_API_TOKEN = '';
    const req = new Request('http://x/api/items', { headers: { authorization: 'Bearer ' } });
    await expect(requireUser(req, { getSessionUserId: noSession })).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it('refuse une session Supabase qui n’est pas celle du propriétaire', async () => {
    const req = new Request('http://x/api/items');
    await expect(requireUser(req, { getSessionUserId: async () => 'inconnu' })).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it('refuse toute session si RAYON_OWNER_ID n’est pas défini', async () => {
    process.env.RAYON_OWNER_ID = '';
    const req = new Request('http://x/api/items');
    await expect(requireUser(req, { getSessionUserId: async () => 'owner-uuid' })).rejects.toBeInstanceOf(UnauthorizedError);
  });
});
