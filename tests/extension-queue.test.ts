import { describe, it, expect } from 'vitest';
// @ts-expect-error module JS de l'extension (sans types)
import { sendOrQueue, flushQueue } from '../extension/lib/queue.js';

function memStorage() {
  const data: Record<string, unknown> = {};
  return { data, get: async (k: string) => ({ [k]: data[k] }), set: async (o: Record<string, unknown>) => { Object.assign(data, o); } };
}

describe('file d’envoi de l’extension', () => {
  it('met en file quand l’API ne répond pas, puis renvoie au flush', async () => {
    const storage = memStorage();
    let online = false;
    const sent: unknown[] = [];
    const post = async (p: unknown) => { if (!online) throw new TypeError('offline'); sent.push(p); return { ok: true, status: 201 }; };
    expect(await sendOrQueue({ url: 'https://a' }, { post, storage })).toBe('queued');
    expect(storage.data.queue).toHaveLength(1);
    online = true;
    expect(await flushQueue({ post, storage })).toBe(1);
    expect(sent).toEqual([{ url: 'https://a' }]);
    expect(storage.data.queue).toEqual([]);
  });

  it('ne met pas en file une erreur 401 (clé invalide) ou 400', async () => {
    const storage = memStorage();
    const post = async () => ({ ok: false, status: 401 });
    expect(await sendOrQueue({ url: 'https://a' }, { post, storage })).toBe('rejected');
    expect(storage.data.queue ?? []).toEqual([]);
  });
});
