// Mise à jour sans réinstaller : le navigateur télécharge la nouvelle version en arrière-plan,
// l'appli affiche un message, et la personne choisit quand elle bascule.
import { signal } from '@preact/signals';
import { CHANGELOG } from '../changelog.js';

export const updateReady = signal(false);
export const whatsNew = signal(null);
let waiting = null;

export async function watchUpdates(url) {
  try {
    const last = localStorage.getItem('version');
    if (last && last !== CHANGELOG[0].v) whatsNew.value = CHANGELOG[0].text;
    localStorage.setItem('version', CHANGELOG[0].v);
  } catch { /* stockage privé */ }
  const reg = await navigator.serviceWorker.register(url, { updateViaCache: 'none' });
  const ready = (sw) => { if (sw && navigator.serviceWorker.controller) { waiting = sw; updateReady.value = true; } };
  ready(reg.waiting);
  reg.addEventListener('updatefound', () => {
    const sw = reg.installing;
    sw?.addEventListener('statechange', () => sw.state === 'installed' && ready(sw));
  });
  const check = () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); };
  document.addEventListener('visibilitychange', check);
  setInterval(check, 30 * 60e3);
}
export function applyUpdate() {
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  waiting.postMessage({ type: 'SKIP_WAITING' });
}
