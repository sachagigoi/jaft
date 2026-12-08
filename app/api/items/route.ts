import { NextResponse } from 'next/server';
import { requireUser, UnauthorizedError } from '@/lib/auth';
import { ingestItem } from '@/lib/items/ingest';
import { getStore } from '@/lib/store';
import { enqueueEnrichAndClassify } from '@/lib/pipeline';
import type { Origin } from '@/lib/items/types';

const ORIGINS: Origin[] = ['extension', 'shortcut'];

export async function POST(req: Request) {
  let userId: string;
  try {
    ({ userId } = await requireUser(req));
  } catch (e) {
    if (e instanceof UnauthorizedError) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    throw e;
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'JSON attendu' }, { status: 400 });
  const origin: Origin = ORIGINS.includes(body.origin) ? body.origin : 'extension';
  const url = typeof body.url === 'string' ? body.url : '';
  if (!url) return NextResponse.json({ error: 'url manquante' }, { status: 400 });

  try {
    const result = await ingestItem(
      { url, text: typeof body.text === 'string' ? body.text : undefined, meta: body.meta, origin },
      { store: getStore(), ownerId: userId, onCreated: enqueueEnrichAndClassify },
    );
    return NextResponse.json(result, { status: result.created ? 201 : 200 });
  } catch (e) {
    if (e instanceof TypeError || (e instanceof Error && e.message.startsWith('URL'))) {
      return NextResponse.json({ error: 'URL invalide' }, { status: 400 });
    }
    throw e;
  }
}
