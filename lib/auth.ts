import { timingSafeEqual } from 'node:crypto';

export class UnauthorizedError extends Error {
  constructor() {
    super('Unauthorized');
    this.name = 'UnauthorizedError';
  }
}

export type AuthDeps = { getSessionUserId: () => Promise<string | null> };

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

async function defaultSessionUserId(): Promise<string | null> {
  const { createServerSupabase } = await import('@/lib/supabase/server');
  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

/** Accepte la session Supabase du propriétaire (RAYON_OWNER_ID) ou `Authorization: Bearer RAYON_API_TOKEN` (extension, Raccourci, cron). */
export async function requireUser(
  req: Request,
  deps: AuthDeps = { getSessionUserId: defaultSessionUserId },
): Promise<{ userId: string }> {
  const header = req.headers.get('authorization') ?? '';
  const expected = process.env.RAYON_API_TOKEN ?? '';
  const owner = process.env.RAYON_OWNER_ID ?? '';
  if (header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    if (expected && owner && token && safeEqual(token, expected)) return { userId: owner };
    throw new UnauthorizedError();
  }
  const userId = await deps.getSessionUserId();
  // app mono-utilisateur : une session valide ne suffit pas, il faut être le propriétaire
  if (userId && owner && userId === owner) return { userId };
  throw new UnauthorizedError();
}
