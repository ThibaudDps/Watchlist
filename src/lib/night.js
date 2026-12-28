// Logique pure de la soirée : composition du paquet et calcul des matchs.
export const GENRES = [
  { n: 'Tous' },
  { n: 'Comédie', m: [35], t: [35] },
  { n: 'Action', m: [28, 12], t: [10759] },
  { n: 'Suspense', m: [53, 9648], t: [9648] },
  { n: 'Policier', m: [80], t: [80] },
  { n: 'SF et fantastique', m: [878, 14], t: [10765] },
  { n: 'Drame', m: [18], t: [18] },
  { n: 'Romance', m: [10749] },
  { n: 'Horreur', m: [27] },
  { n: 'Animation', m: [16], t: [16] },
  { n: 'Famille', m: [10751], t: [10751, 10762] },
  { n: 'Documentaire', m: [99], t: [99] },
];
export const genresFor = (film) => GENRES.filter((g, i) => !i || g[film ? 'm' : 't']);
export const SPANS = [
  { n: 'Ce soir', end: () => { const d = new Date(); if (d.getHours() >= 4) d.setDate(d.getDate() + 1); return d.setHours(4, 0, 0, 0); } },
  { n: '24 h', end: () => Date.now() + 864e5 },
  { n: '3 jours', end: () => Date.now() + 3 * 864e5 },
];
/** Une session sans date de fin (première version) reste ouverte. */
export const over = (n) => Boolean(n.end) && Date.now() > n.end;
export const DECK = 20;

/** D'abord les envies communes, puis celles de chacun, puis les recos échangées, puis les suggestions. */
export function buildDeck({ who, libs, recos, extra, film, genres, skip = [] }) {
  const ok = (t) => (t.k[0] === 'm') === film && (!genres?.length || t.g?.some((g) => genres.includes(g)));
  const seen = new Set(skip);
  who.forEach((m) => Object.values(libs[m] ?? {}).forEach((e) => e.s !== 'todo' && seen.add(e.t.k)));
  const wish = new Map();
  who.forEach((m) => Object.values(libs[m] ?? {}).forEach((e) => {
    if (e.s !== 'todo' || !ok(e.t)) return;
    const w = wish.get(e.t.k) ?? { t: e.t, n: 0, at: 0 };
    wish.set(e.t.k, { t: e.t, n: w.n + 1, at: Math.max(w.at, e.at ?? 0) });
  }));
  const wishes = [...wish.values()].sort((a, b) => b.n - a.n || b.at - a.at).map((w) => w.t);
  const sent = recos.filter((r) => who.includes(r.from) && r.to.some((m) => who.includes(m)) && ok(r.t)).map((r) => r.t);
  const deck = [];
  const push = (list, max) => {
    for (const t of list) {
      if (deck.length >= max) return;
      if (!seen.has(t.k)) { seen.add(t.k); deck.push(t); }
    }
  };
  push([...wishes, ...sent], 14); // on garde de la place pour des découvertes
  push(extra.filter(ok), DECK);
  push([...wishes, ...sent], DECK);
  return deck;
}

export const matches = (n) => n.deck.filter((t) => n.who.every((m) => n.votes?.[m]?.[t.k]));
export const count = (n, m) => Object.values(n.votes?.[m] ?? {}).filter((v) => v != null).length;
export const done = (n, m) => count(n, m) >= n.deck.length;
