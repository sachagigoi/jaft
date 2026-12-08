import { NextResponse } from 'next/server';
import { requireUser, UnauthorizedError } from '@/lib/auth';
import { ingestItem } from '@/lib/items/ingest';
import { parseItemRequest } from '@/lib/items/request';
import { getStore } from '@/lib/store';
import { enqueueEnrichAndClassify } from '@/lib/pipeline';

export async function POST(req: Request) {
  let userId: string;
  try {
    ({ userId } = await requireUser(req));
  } catch (e) {
    if (e instanceof UnauthorizedError) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    throw e;
  }

  const parsed = parseItemRequest(await req.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const result = await ingestItem(parsed.input, { store: getStore(), ownerId: userId, onCreated: enqueueEnrichAndClassify });
    return NextResponse.json(result, { status: result.created ? 201 : 200 });
  } catch (e) {
    if (e instanceof TypeError || (e instanceof Error && e.message.startsWith('URL'))) {
      return NextResponse.json({ error: 'URL invalide' }, { status: 400 });
    }
    throw e;
  }
}
