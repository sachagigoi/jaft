const KEY = 'queue';
const MAX = 200;

async function readQueue(storage) {
  return (await storage.get(KEY))[KEY] ?? [];
}

/** Envoie ; en cas d'erreur réseau ou serveur (5xx, 429), garde le contenu pour plus tard. */
export async function sendOrQueue(payload, { post, storage }) {
  try {
    const res = await post(payload);
    if (res.ok) return 'sent';
    if (res.status >= 500 || res.status === 429) throw new Error(String(res.status));
    return 'rejected';
  } catch {
    const q = await readQueue(storage);
    await storage.set({ [KEY]: [...q, payload].slice(-MAX) });
    return 'queued';
  }
}

/** Renvoie ce qui est en file ; renvoie le nombre d'envois réussis. */
export async function flushQueue({ post, storage }) {
  const q = await readQueue(storage);
  const left = [];
  let sent = 0;
  for (const p of q) {
    try {
      const res = await post(p);
      if (res.ok) sent++;
      else if (res.status >= 500 || res.status === 429) left.push(p);
    } catch {
      left.push(p);
    }
  }
  await storage.set({ [KEY]: left });
  return sent;
}
