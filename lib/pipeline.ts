import { after } from 'next/server';
import { getStore } from '@/lib/store';
import { enrichAndClassify } from '@/lib/classify/run';

/** Lance l'enrichissement + la classification après la réponse HTTP ; le cron reprend les éléments restés pending. */
export function enqueueEnrichAndClassify(itemId: string): void {
  after(() => enrichAndClassify(itemId, { store: getStore() }));
}
