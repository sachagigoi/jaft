import { NextResponse } from 'next/server';
import { isCronRequest } from '@/lib/cron';
import { getStore } from '@/lib/store';
import { classifyPending } from '@/lib/classify/run';

export const maxDuration = 300;

export async function GET(req: Request) {
  if (!isCronRequest(req)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const processed = await classifyPending({ store: getStore() }, 50);
  return NextResponse.json({ processed });
}
