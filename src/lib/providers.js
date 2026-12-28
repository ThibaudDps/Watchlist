// TMDB liste séparément « Netflix » et « Netflix Standard with Ads » : on les regroupe.
export const cleanName = (n) => n.replace(/\s+(Standard|Basic)?\s*(with Ads|avec pub.*)$/i, '').replace(/^Amazon Prime Video$/i, 'Prime Video').trim();

export function mergeProviders(list = []) {
  const seen = new Map();
  for (const p of list) {
    const n = cleanName(p.n);
    if (!seen.has(n)) seen.set(n, { ...p, n });
  }
  return [...seen.values()];
}

const SEARCH = {
  Netflix: (q) => `https://www.netflix.com/search?q=${q}`,
  'Prime Video': (q) => `https://www.primevideo.com/search?phrase=${q}`,
};
export const openUrl = (p, title, fallback) => SEARCH[p.n]?.(encodeURIComponent(title)) ?? fallback;

/** Où regarder, du plus simple au moins simple pour ces abonnements. */
export function availability(prov, mine = []) {
  const incl = mergeProviders(prov?.incl);
  const names = new Set(mine.map((p) => p.n));
  const owned = incl.filter((p) => names.has(p.n));
  const paid = mergeProviders(prov?.paid);
  const kind = owned.length ? 'owned' : incl.length ? 'other' : paid.length ? 'paid' : 'none';
  return { kind, owned, incl, paid };
}
export function availabilityLabel(a) {
  if (a.kind === 'owned') return `Sur ${a.owned[0].n}`;
  if (a.kind === 'other') return `Sur ${a.incl[0].n}`;
  if (a.kind === 'paid') return 'En location ou achat';
  return 'À trouver par soi-même';
}
