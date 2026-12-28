// Mise à jour sans réinstaller : le navigateur télécharge la nouvelle version en arrière-plan,
// une fenêtre dit ce qui change, et la personne choisit quand elle bascule.
import { signal } from '@preact/signals';
import { CHANGELOG, since } from '../changelog.js';

/** null, ou { ready, items } : ready = à installer, sinon déjà installée. */
export const news = signal(null);
const HERE = CHANGELOG[0].v;
let waiting = null;
const seen = (v) => { try { localStorage.setItem('version', v); } catch { /* stockage privé */ } };

export async function watchUpdates(url) {
  let last = null;
  try { last = localStorage.getItem('version'); } catch { /* stockage privé */ }
  if (last && last !== HERE) news.value = { ready: false, items: since(CHANGELOG, last) };
  seen(HERE);
  const reg = await navigator.serviceWorker.register(url, { updateViaCache: 'none' });
  const ready = async (sw) => {
    if (!sw || !navigator.serviceWorker.controller) return;
    waiting = sw;
    // L'appli ouverte est l'ancienne : la liste des changements se lit dans la version en ligne.
    const log = await fetch('changelog.json', { cache: 'no-store' }).then((r) => r.json()).catch(() => null);
    news.value = { ready: true, v: log?.[0].v, items: log ? since(log, HERE) : [] };
  };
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
  if (news.value.v) seen(news.value.v); // déjà lue ici, inutile de la remontrer après
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  waiting.postMessage({ type: 'SKIP_WAITING' });
}
