import { collectBookmarks } from './lib/bookmarks.js';
import { sendOrQueue } from './lib/queue.js';
import { post, storage, getSettings } from './lib/api.js';

const appUrl = document.getElementById('appUrl');
const token = document.getElementById('token');
const status = document.getElementById('status');

chrome.storage.sync.get(['appUrl', 'token']).then((s) => { appUrl.value = s.appUrl ?? ''; token.value = s.token ?? ''; });

document.getElementById('save').addEventListener('click', async () => {
  const url = appUrl.value.trim().replace(/\/+$/, '');
  if (!/^https:\/\//.test(url)) { status.textContent = 'L’adresse doit commencer par https://'; return; }
  // n'autorise que l'adresse de ton app (pas tous les sites)
  const granted = await chrome.permissions.request({ origins: [`${url}/*`] });
  if (!granted) { status.textContent = 'Autorisation refusée : l’extension ne pourra pas joindre l’app.'; return; }
  await chrome.storage.sync.set({ appUrl: url, token: token.value.trim() });
  status.textContent = 'Enregistré.';
});

const importBtn = document.getElementById('import');
const importStatus = document.getElementById('importStatus');
importBtn.addEventListener('click', async () => {
  const { appUrl, token } = await getSettings();
  if (!appUrl || !token) { importStatus.textContent = 'Enregistre d’abord l’adresse et la clé.'; return; }
  importBtn.disabled = true;
  const since = Date.now() - 730 * 86400000;
  const list = collectBookmarks(await chrome.bookmarks.getTree(), since);
  let done = 0;
  let queued = 0;
  for (const p of list) {
    const r = await sendOrQueue(p, { post, storage });
    if (r === 'queued') queued++;
    done++;
    importStatus.textContent = `${done}/${list.length} envoyés…`;
  }
  importStatus.textContent = `${list.length} favoris envoyés${queued ? ` (${queued} seront réessayés plus tard)` : ''}.`;
  importBtn.disabled = false;
});
