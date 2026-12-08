/** Réglages (URL de l'app + clé personnelle) et appel à POST /api/items. */
export async function getSettings() {
  const { appUrl = '', token = '' } = await chrome.storage.sync.get(['appUrl', 'token']);
  return { appUrl: appUrl.replace(/\/+$/, ''), token };
}

export async function post(payload) {
  const { appUrl, token } = await getSettings();
  if (!appUrl || !token) return { ok: false, status: 401 };
  const res = await fetch(`${appUrl}/api/items`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  return { ok: res.ok, status: res.status };
}

export const storage = {
  get: (k) => chrome.storage.local.get(k),
  set: (o) => chrome.storage.local.set(o),
};
