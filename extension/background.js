import { buildPayload } from './lib/payload.js';
import { sendOrQueue, flushQueue } from './lib/queue.js';
import { post, storage } from './lib/api.js';

// Un nouveau favori → envoyé à Jaft
chrome.bookmarks.onCreated.addListener(async (_id, node) => {
  if (!node.url) return; // dossier
  const payload = buildPayload(node.url, { title: node.title });
  if (payload) await sendOrQueue(payload, { post, storage });
});

// Réessai régulier de ce qui n'a pas pu partir
chrome.runtime.onInstalled.addListener(() => chrome.alarms.create('flush', { periodInMinutes: 10 }));
chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'flush') flushQueue({ post, storage }); });
