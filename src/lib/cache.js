// Petit cache clé/valeur dans IndexedDB : les fiches déjà ouvertes restent lisibles hors ligne.
let dbp;
const db = () => (dbp ??= new Promise((ok, ko) => {
  const r = indexedDB.open('watchlist-cache', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => ko(r.error);
}));
const run = async (mode, fn) => {
  const store = (await db()).transaction('kv', mode).objectStore('kv');
  return new Promise((ok, ko) => {
    const r = fn(store);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
};

/** Renvoie la valeur fraîche si possible, sinon la dernière version gardée en local. */
export async function cached(key, maxAgeMs, load) {
  const hit = await run('readonly', (s) => s.get(key)).catch(() => null);
  if (hit && Date.now() - hit.at < maxAgeMs) return hit.v;
  try {
    const v = await load();
    run('readwrite', (s) => s.put({ v, at: Date.now() }, key)).catch(() => {});
    return v;
  } catch (e) {
    if (hit) return hit.v;
    throw e;
  }
}
