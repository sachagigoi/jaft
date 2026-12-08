import { after } from 'next/server';

/** Lance l'enrichissement + la classification après la réponse HTTP (rempli en Task 4). */
export function enqueueEnrichAndClassify(itemId: string): void {
  after(async () => {
    void itemId; // branché sur enrichAndClassify en Task 4 ; le cron reprend les éléments pending
  });
}
