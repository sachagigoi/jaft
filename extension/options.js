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
