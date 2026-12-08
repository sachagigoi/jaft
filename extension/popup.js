import { buildPayload } from './lib/payload.js';
import { sendOrQueue, flushQueue } from './lib/queue.js';
import { post, storage, getSettings } from './lib/api.js';

const btn = document.getElementById('send');
const status = document.getElementById('status');

/** Lu dans la page : titre et balises OG (utile pour Instagram, dont le serveur ne voit rien). */
function readPage() {
  const og = (p) => document.querySelector(`meta[property="${p}"]`)?.getAttribute('content') || undefined;
  return { title: og('og:title') || document.title, ogDescription: og('og:description'), ogImage: og('og:image') };
}

btn.addEventListener('click', async () => {
  const { appUrl, token } = await getSettings();
  if (!appUrl || !token) { status.textContent = 'Renseigne l’adresse de l’app et ta clé dans les réglages.'; return; }
  btn.disabled = true;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let doc = { title: tab.title };
  try {
    const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: readPage });
    if (res?.result) doc = res.result;
  } catch { /* page protégée : on garde le titre de l'onglet */ }
  const payload = buildPayload(tab.url, doc);
  if (!payload) { status.textContent = 'Cette page ne peut pas être envoyée.'; btn.disabled = false; return; }
  const r = await sendOrQueue(payload, { post, storage });
  status.textContent = r === 'sent' ? 'Envoyé. C’est rangé.' : r === 'queued' ? 'Pas de réponse : réessai automatique plus tard.' : 'Refusé : vérifie ta clé dans les réglages.';
  if (r === 'sent') flushQueue({ post, storage });
  btn.disabled = false;
});
